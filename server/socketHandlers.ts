import { Server, Socket, type DefaultEventsMap } from 'socket.io';
import { rooms, defaultDeck } from './store.js';
import { dealAndBroadcastGame, buildSafeRoomInfo, freshMovement } from './game.js';
import type { Card, Player, Room, SocketData } from './types.js';
import { TURN_DURATION_MS } from './types.js';
import { passageTarget, reachableFrom, roomKey, ROOMS, parseKey, stepTarget, isDirection, type StepDirection } from './board.js';

type GameServer = Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;
type GameSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;

const DISPROVE_CHOICE_TIMEOUT_MS = 20_000;
// Mismo tope que MAX_CARD_IMAGE_CHARS de shared/ (el server no importa de shared, ver CLAUDE.md §1).
const MAX_CARD_IMAGE_CHARS = 120_000;
const CARD_TYPE_VALUES: readonly string[] = ['suspect', 'weapon', 'place'];

// Un mazo viene del cliente: se descarta todo campo que no sea nombre, tipo o
// imagen válida, así un cliente no puede colar datos arbitrarios en la mesa.
function sanitizeDeck(raw: unknown): Card[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): Card[] => {
    if (!item || typeof item !== 'object') return [];
    const { name, type, image } = item as Record<string, unknown>;
    if (typeof name !== 'string' || typeof type !== 'string' || !CARD_TYPE_VALUES.includes(type)) return [];
    const card: Card = { name: name.slice(0, 32), type: type as Card['type'] };
    if (typeof image === 'string' && image.startsWith('data:image/') && image.length <= MAX_CARD_IMAGE_CHARS) {
      card.image = image;
    }
    return [card];
  });
}
const BOT_ROLL_DELAY_MS = 1000;
const BOT_END_DELAY_MS = 2000;

interface DisproveInfo {
  accuserSocketId: string;
  accuserName: string;
  suspect: string;
  weapon: string;
  place: string;
  disproverSocketId: string;
  disproverName: string;
  options: Card[];
}

interface PendingDisprove extends DisproveInfo {
  timeout: ReturnType<typeof setTimeout>;
}

// Acusación en espera de que el jugador que puede desmentir elija qué carta mostrar (una por mesa a la vez)
const pendingDisproves = new Map<string, PendingDisprove>();

function clearPendingDisprove(roomId: string) {
  const pending = pendingDisproves.get(roomId);
  if (pending) {
    clearTimeout(pending.timeout);
    pendingDisproves.delete(roomId);
  }
}

/** Envía la mesa a todos sin datos secretos (ver buildSafeRoomInfo). */
function emitRoom(io: GameServer, roomId: string, room: Room) {
  io.to(roomId).emit("roomUpdated", buildSafeRoomInfo(room));
}

/** Turno actual: quién juega y si sigue siendo el mismo que se programó. */
function isStillTurnOf(room: Room, playerId: string): boolean {
  return room.status === 'playing' && room.players[room.turnIndex]?.id === playerId;
}

/** Claves de las casillas ocupadas por peones de otros jugadores: bloquean el paso. */
function occupiedBy(room: Room, playerId: string): Set<string> {
  const out = new Set<string>();
  for (const [id, key] of Object.entries(room.pawns)) {
    if (id !== playerId && key.startsWith('c:')) out.add(key);
  }
  return out;
}

/** Tira los dos dados (suma) y calcula los destinos. Lo usan jugadores y bots. */
function rollFor(room: Room, playerId: string): number | null {
  const pawn = room.pawns[playerId];
  if (!pawn) return null;
  const roll = 1 + Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6);
  const reachable = reachableFrom(pawn, roll, occupiedBy(room, playerId));
  // Sin ningún camino de ese largo no hay qué elegir: el movimiento queda hecho
  // (conservando el número, para avisar) y el turno no se traba.
  room.movement = { phase: reachable.length > 0 ? 'move' : 'done', roll, reachable, left: roll, path: [pawn] };
  return roll;
}

/** Mueve el peón y cierra la parte de movimiento del turno. */
function placePawn(room: Room, playerId: string, target: string) {
  room.pawns[playerId] = target;
  room.movement = { phase: 'done', roll: null, reachable: [] };
}

/** Un paso con el teclado. Devuelve false si ese paso no se puede dar. */
function stepFor(room: Room, playerId: string, dir: StepDirection): boolean {
  const pawn = room.pawns[playerId];
  const { roll, left = 0, path = [] } = room.movement;
  if (!pawn || roll === null) return false;

  const occupied = occupiedBy(room, playerId);
  const next = stepTarget(pawn, dir, occupied);
  if (!next) return false;

  let walked: string[];
  let remaining: number;
  if (next === path[path.length - 2]) {
    // Volver sobre el último paso lo deshace: con el teclado es fácil equivocarse.
    walked = path.slice(0, -1);
    remaining = left + (pawn.startsWith('c:') ? 1 : 0);
  } else {
    if (path.includes(next)) return false;
    if (next.startsWith('r:')) {
      placePawn(room, playerId, next);
      return true;
    }
    walked = [...path, next];
    remaining = left - 1;
    if (remaining < 0) return false;
    if (remaining === 0) {
      placePawn(room, playerId, next);
      return true;
    }
  }

  // Solo se permite el paso si después todavía se puede completar el número justo.
  const reachable = reachableFrom(next, remaining, occupied, walked);
  if (reachable.length === 0) return false;
  room.pawns[playerId] = next;
  room.movement = { phase: 'move', roll, reachable, left: remaining, path: walked };
  return true;
}

// Turno de un bot: tira, se mueve (a un destino al azar, con pasadizo a veces) y pasa.
function scheduleBotTurn(io: GameServer, roomId: string, room: Room, botId: string) {
  setTimeout(() => {
    if (!isStillTurnOf(room, botId)) return;
    if (room.mode === 'cartas') {
      // Sin tablero el bot solo pasa su turno.
      setTimeout(() => {
        if (isStillTurnOf(room, botId)) advanceTurnAndHandleBots(io, roomId, room);
      }, BOT_END_DELAY_MS);
      return;
    }
    const pawn = room.pawns[botId];
    const useSecret = room.movement.phase === 'roll' && pawn !== undefined && passageTarget(pawn) !== null && Math.random() < 0.5;
    if (useSecret && pawn) {
      const target = passageTarget(pawn)!;
      placePawn(room, botId, roomKey(target));
    } else {
      const roll = rollFor(room, botId);
      // Los bots no arriesgan la acusación final, así que no van a esa sala.
      const options = room.movement.reachable.filter(k => k !== roomKey('accusation'));
      if (roll !== null && options.length > 0) {
        placePawn(room, botId, options[Math.floor(Math.random() * options.length)]!);
      }
    }
    emitRoom(io, roomId, room);

    setTimeout(() => {
      if (isStillTurnOf(room, botId)) advanceTurnAndHandleBots(io, roomId, room);
    }, BOT_END_DELAY_MS);
  }, BOT_ROLL_DELAY_MS);
}

// FUNCIÓN AUXILIAR: Pasa el turno, y si cae en un bot, el bot juega solo
function advanceTurnAndHandleBots(io: GameServer, roomId: string, room: Room) {
  // Una caminata sin terminar no cuenta: el peón vuelve a donde empezó el turno.
  const leaving = room.players[room.turnIndex];
  const origin = room.movement.phase === 'move' ? room.movement.path?.[0] : undefined;
  if (leaving && origin) room.pawns[leaving.id] = origin;

  // Quien falló la acusación final no vuelve a jugar.
  do {
    room.turnIndex = (room.turnIndex + 1) % room.players.length;
  } while (room.eliminated?.includes(room.players[room.turnIndex]!.id) &&
    room.players.some(p => !room.eliminated!.includes(p.id)));
  room.turnStartedAt = Date.now();
  room.movement = freshMovement(room);
  emitRoom(io, roomId, room);

  const currentPlayer = room.players[room.turnIndex];
  if (currentPlayer?.isBot) {
    scheduleBotTurn(io, roomId, room, currentPlayer.id);
  }
}

// Notifica a todos el resultado de una acusación desmentida, con la carta ya elegida
function resolveDisprove(io: GameServer, room: Room, roomId: string, info: DisproveInfo, cardShown: string) {
  const { accuserSocketId, accuserName, disproverSocketId, disproverName, suspect, weapon, place } = info;

  room.players.forEach(p => {
    if (p.socketId === accuserSocketId) {
      io.to(p.socketId).emit("accusationResult", {
        message: `Preguntaste por:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n❌ ${disproverName} desmintió tu teoría mostrándote: ${cardShown}`,
        victorious: false,
        revealedCard: cardShown
      });
    } else if (p.socketId === disproverSocketId) {
      io.to(p.socketId).emit("accusationResult", {
        message: `${accuserName} sugirió a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n👁️ Fuiste tú quien lo desmintió mostrándole: ${cardShown}`,
        victorious: false
      });
    } else {
      io.to(p.socketId).emit("accusationResult", {
        message: `${accuserName} sugirió a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n❌ ${disproverName} lo desmintió.`,
        victorious: false
      });
    }
  });
  advanceTurnAndHandleBots(io, roomId, room);
}

/** Acusación final del tablero: si acierta gana; si no, queda fuera. */
function resolveFinalAccusation(
  io: GameServer,
  socket: GameSocket,
  roomId: string,
  room: Room,
  accuser: Player,
  { suspect, weapon, place }: { suspect: string; weapon: string; place: string }
) {
  const envelope = room.envelope;
  if (!envelope) return;
  const summary = `🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}`;

  if (envelope.suspect.name === suspect && envelope.weapon.name === weapon && envelope.place.name === place) {
    io.to(roomId).emit("accusationResult", { message: `¡${accuser.name} resolvió el caso!\n${summary}`, victorious: true });
    io.to(roomId).emit("gameOver", { winner: accuser.name });
    return;
  }

  room.eliminated = [...(room.eliminated ?? []), accuser.id];
  socket.emit("accusationResult", {
    message: `Tu acusación es incorrecta.\n${summary}\n\nYa no jugás turnos, pero seguís desmintiendo.`,
    victorious: false
  });
  socket.to(roomId).emit("accusationResult", {
    message: `${accuser.name} hizo una acusación final incorrecta y queda fuera.\n${summary}`,
    victorious: false
  });

  // Sin personas en juego los bots se turnarían para siempre: termina la partida.
  if (room.players.every(p => p.isBot || room.eliminated!.includes(p.id))) {
    emitRoom(io, roomId, room);
    io.to(roomId).emit("gameOver", { winner: 'nadie: el culpable escapó' });
    return;
  }
  advanceTurnAndHandleBots(io, roomId, room);
}

export function registerSocketHandlers(io: GameServer, socket: GameSocket) {
  console.log(`Usuario conectado: ${socket.id} (${socket.data.user.username})`);

  // 1. CREAR MESA
  socket.on("createRoom", ({ playerName }, callback) => {
    const roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    const account = socket.data.user;

    const newPlayer: Player = {
      id: account.id,
      socketId: socket.id,
      name: playerName || account.displayName,
      isHost: true,
      cards: [],
      connected: true,
      avatarUrl: account.avatarUrl
    };

    rooms[roomId] = {
      id: roomId,
      mode: 'tablero',
      players: [newPlayer],
      status: 'waiting',
      turnIndex: 0,
      startingTurnIndex: -1,
      deck: [...defaultDeck],
      turnStartedAt: 0,
      turnDurationMs: TURN_DURATION_MS,
      pawns: {},
      movement: { phase: 'roll', roll: null, reachable: [] }
    };

    socket.join(roomId);
    callback({ room: buildSafeRoomInfo(rooms[roomId]!), userId: account.id });
    console.log(`${newPlayer.name} creó la mesa ${roomId}`);
  });

  // 2. UNIRSE A MESA
  socket.on("joinRoom", ({ playerName, roomId }, callback) => {
    const room = rooms[roomId];
    if (!room) return callback({ error: "La mesa no existe." });

    const account = socket.data.user;
    const existingPlayer = room.players.find(p => p.id === account.id);

    if (existingPlayer) {
      existingPlayer.socketId = socket.id;
      existingPlayer.connected = true;
      existingPlayer.avatarUrl = account.avatarUrl;
      socket.join(roomId);

      if (room.status === 'playing') {
        const safeRoomInfo = buildSafeRoomInfo(room);
        socket.emit("gameStarted", { room: safeRoomInfo, myCards: existingPlayer.cards });
      }

      emitRoom(io, roomId, room);
      console.log(`${existingPlayer.name} se RECONECTÓ a la mesa ${roomId}`);
      return callback({ room: buildSafeRoomInfo(room), userId: existingPlayer.id });
    }

    if (room.status !== 'waiting') return callback({ error: "La partida ya empezó." });

    const newPlayer: Player = {
      id: account.id,
      socketId: socket.id,
      name: playerName || account.displayName,
      isHost: false,
      cards: [],
      connected: true,
      avatarUrl: account.avatarUrl
    };

    room.players.push(newPlayer);
    socket.join(roomId);

    emitRoom(io, roomId, room);
    callback({ room: buildSafeRoomInfo(room), userId: newPlayer.id });
    console.log(`${newPlayer.name} se unió a la mesa ${roomId}`);
  });

  // 3. GESTIÓN DE BOTS
  socket.on("addBot", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting' && room.players.length < 10) {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        const botCount = room.players.filter(p => p.isBot).length;
        const newBot: Player = {
          id: `bot-${Date.now()}-${Math.random()}`,
          socketId: `fake-socket-${Date.now()}`,
          name: `🤖 Bot ${botCount + 1}`,
          isHost: false,
          cards: [],
          connected: true,
          isBot: true
        };
        room.players.push(newBot);
        emitRoom(io, roomId, room);
      }
    }
  });

  socket.on("removeBot", ({ roomId, botId }) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        room.players = room.players.filter(p => p.id !== botId);
        emitRoom(io, roomId, room);
      }
    }
  });

  // 4. EXPULSAR JUGADOR (KICK)
  socket.on("kickPlayer", ({ roomId, playerId }) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const requester = room.players.find(p => p.socketId === socket.id);

      if (requester && requester.isHost && requester.id !== playerId) {
        const playerToKick = room.players.find(p => p.id === playerId);

        if (playerToKick && !playerToKick.isBot) {
          // A) Lo borramos de la lista de la mesa
          room.players = room.players.filter(p => p.id !== playerId);

          // B) Buscamos su conexión física de red (Socket) y la obligamos a abandonar el canal
          const targetSocket = io.sockets.sockets.get(playerToKick.socketId);
          if (targetSocket) {
            targetSocket.leave(roomId); // ¡La magia para que deje de ser un fantasma!
          }

          // C) Le mandamos el mensaje personal de expulsión
          io.to(playerToKick.socketId).emit("kicked", { message: "Has sido expulsado de la mesa por el anfitrión." });

          // D) Actualizamos la mesa para los que quedaron adentro
          emitRoom(io, roomId, room);
        }
      }
    }
  });

  // 5. CHAT DE LA MESA (disponible tanto en el lobby como durante la partida)
  socket.on("lobbyChat", ({ roomId, text }: { roomId: string; text: string }) => {
    const room = rooms[roomId];
    if (!room) return;

    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;

    const trimmed = String(text ?? "").trim().slice(0, 500);
    if (!trimmed) return;

    io.to(roomId).emit("lobbyChatMessage", {
      senderId: player.id,
      senderName: player.name,
      text: trimmed,
      ts: Date.now()
    });
  });

  // 6. DESCONEXIÓN
  socket.on("disconnect", () => {
    console.log(`Socket desconectado: ${socket.id}`);
    for (const roomId in rooms) {
      const room = rooms[roomId];
      if (!room) continue;
      const player = room.players.find(p => p.socketId === socket.id);

      if (player) {
        player.connected = false;
        console.log(`${player.name} perdió la conexión en la mesa ${roomId}`);
        emitRoom(io, roomId, room);
        break;
      }
    }
  });

  // 7. ACTUALIZAR MAZO
  socket.on("updateDeck", ({ roomId, newDeck }) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        room.deck = sanitizeDeck(newDeck);
        emitRoom(io, roomId, room);
        console.log(`Mazo actualizado en mesa ${roomId}`);
      }
    }
  });

  // 8. INICIAR PARTIDA
  socket.on("startGame", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        if (room.startingTurnIndex === -1) {
          room.startingTurnIndex = Math.floor(Math.random() * room.players.length);
        }
        room.turnIndex = room.startingTurnIndex;
        dealAndBroadcastGame(io, roomId, room);

        const startingPlayer = room.players[room.turnIndex];
        if (startingPlayer?.isBot) {
          scheduleBotTurn(io, roomId, room, startingPlayer.id);
        }
      }
    }
  });

  // 9. REINICIAR PARTIDA
  socket.on("restartGame", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        clearPendingDisprove(roomId);
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;
        dealAndBroadcastGame(io, roomId, room);

        const startingPlayer = room.players[room.turnIndex];
        if (startingPlayer?.isBot) {
          scheduleBotTurn(io, roomId, room, startingPlayer.id);
        }
      }
    }
  });

  // 10. VOLVER AL LOBBY
  socket.on("returnToLobby", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        clearPendingDisprove(roomId);
        room.status = 'waiting';
        delete room.envelope;
        room.pawns = {};
        room.movement = freshMovement(room);
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;

        room.players.forEach(p => p.cards = []);
        emitRoom(io, roomId, room);
      }
    }
  });

  // 11. PASAR TURNO
  socket.on("nextTurn", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const currentPlayer = room.players[room.turnIndex];
      if (currentPlayer && currentPlayer.socketId === socket.id) {
        advanceTurnAndHandleBots(io, roomId, room);
      }
    }
  });

  // 11b. ELEGIR MODO DE JUEGO (solo anfitrión, en el lobby)
  socket.on("updateMode", ({ roomId, mode }: { roomId: string; mode: 'cartas' | 'tablero' }) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'waiting') return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player || !player.isHost) return;
    if (mode !== 'cartas' && mode !== 'tablero') return;

    room.mode = mode;
    emitRoom(io, roomId, room);
  });

  // 12. TIRAR EL DADO (solo el jugador del turno, antes de moverse)
  socket.on("rollDice", (roomId: string) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'playing' || room.mode !== 'tablero') return;
    const current = room.players[room.turnIndex];
    if (!current || current.socketId !== socket.id) return;
    if (room.movement.phase !== 'roll') return;

    if (rollFor(room, current.id) === null) return;
    emitRoom(io, roomId, room);
  });

  // 13. MOVER EL PEÓN A UN DESTINO ALCANZABLE CON EL DADO
  socket.on("movePawn", ({ roomId, target }: { roomId: string; target: string }) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'playing' || room.mode !== 'tablero') return;
    const current = room.players[room.turnIndex];
    if (!current || current.socketId !== socket.id) return;
    if (room.movement.phase !== 'move') return;
    if (!room.movement.reachable.includes(target)) return;

    placePawn(room, current.id, target);
    emitRoom(io, roomId, room);
  });

  // 13b. AVANZAR UNA CASILLA CON EL TECLADO
  socket.on("stepPawn", ({ roomId, dir }: { roomId: string; dir: unknown }) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'playing' || room.mode !== 'tablero') return;
    const current = room.players[room.turnIndex];
    if (!current || current.socketId !== socket.id) return;
    if (room.movement.phase !== 'move' || !isDirection(dir)) return;

    if (stepFor(room, current.id, dir)) emitRoom(io, roomId, room);
  });

  // 14. USAR EL PASADIZO (en vez de tirar el dado, desde una sala con pasadizo)
  socket.on("usePassage", (roomId: string) => {
    const room = rooms[roomId];
    if (!room || room.status !== 'playing' || room.mode !== 'tablero') return;
    const current = room.players[room.turnIndex];
    if (!current || current.socketId !== socket.id) return;
    if (room.movement.phase !== 'roll') return;

    const pawn = room.pawns[current.id];
    const target = pawn ? passageTarget(pawn) : null;
    if (!target) return;

    placePawn(room, current.id, roomKey(target));
    emitRoom(io, roomId, room);
  });

  // 15. HACER ACUSACIÓN / SUGERENCIA
  socket.on("makeAccusation", ({ roomId, suspect, weapon, place }) => {
    const room = rooms[roomId];
    if (!room || room.status !== "playing") return;

    const accuserIndex = room.players.findIndex(p => p.socketId === socket.id);
    if (accuserIndex === -1) return;

    const turnPlayer = room.players[room.turnIndex];
    if (!turnPlayer || turnPlayer.socketId !== socket.id) return;

    const accuser = room.players[accuserIndex];
    if (!accuser) return;

    if (room.eliminated?.includes(accuser.id)) return;

    // Sala de acusación: se compara directo con el sobre, sin desmentidas.
    if (room.mode === 'tablero' && room.pawns[accuser.id] === roomKey('accusation')) {
      resolveFinalAccusation(io, socket, roomId, room, accuser, { suspect, weapon, place });
      return;
    }

    // En modo tablero la deducción se hace desde la sala donde está el peón,
    // y el lugar es esa sala (manual F6420, paso 2).
    if (room.mode === 'tablero') {
      const pawn = room.pawns[accuser.id];
      const pos = pawn ? parseKey(pawn) : null;
      const here = pos?.kind === 'room' ? ROOMS.find(r => r.id === pos.id) : undefined;
      if (!here || place !== here.name) {
        io.to(socket.id).emit("accusationResult", {
          message: here
            ? `Para deducir tenés que nombrar la sala donde estás: ${here.name}.`
            : "Para deducir tenés que estar dentro de una sala.",
          victorious: false
        });
        return;
      }
    }

    // Aviso inmediato para que todos vean el globo de acusación sobre el avatar del jugador
    io.to(roomId).emit("accusationStarted", {
      accuserId: accuser.id,
      suspect,
      weapon,
      place
    });

    let disprover: Player | undefined;
    let matches: Card[] = [];

    for (let i = 1; i < room.players.length; i++) {
      const nextPlayerIndex = (accuserIndex + i) % room.players.length;
      const playerToCheck = room.players[nextPlayerIndex];
      if (!playerToCheck) continue;

      const playerMatches = playerToCheck.cards.filter(c =>
        c.name === suspect || c.name === weapon || c.name === place
      );

      if (playerMatches.length > 0) {
        disprover = playerToCheck;
        matches = playerMatches;
        break;
      }
    }

    if (disprover) {
      const pendingBase = {
        accuserSocketId: socket.id,
        accuserName: accuser.name,
        suspect,
        weapon,
        place,
        disproverSocketId: disprover.socketId,
        disproverName: disprover.name
      };

      if (matches.length > 1 && !disprover.isBot) {
        // Varias cartas coinciden: le toca al jugador elegir cuál mostrar
        const timeout = setTimeout(() => {
          const pending = pendingDisproves.get(roomId);
          if (!pending) return;
          pendingDisproves.delete(roomId);
          const firstOption = pending.options[0];
          if (firstOption) resolveDisprove(io, room, roomId, pending, firstOption.name);
        }, DISPROVE_CHOICE_TIMEOUT_MS);

        pendingDisproves.set(roomId, { ...pendingBase, options: matches, timeout });
        io.to(disprover.socketId).emit("chooseCardToShow", {
          accuserName: accuser.name,
          suspect,
          weapon,
          place,
          options: matches
        });
        return;
      }

      // Una sola carta coincide (o quien desmiente es un bot): se muestra automáticamente
      const cardShown = matches[0]?.name;
      if (cardShown) {
        resolveDisprove(io, room, roomId, { ...pendingBase, options: matches }, cardShown);
      }
    } else if (room.mode === 'tablero') {
      // En el tablero una teoría nunca gana: para eso está la sala de acusación.
      io.to(roomId).emit("accusationResult", {
        message: `${accuser.name} sugirió a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\nNadie pudo desmentirlo.`,
        victorious: false
      });
      advanceTurnAndHandleBots(io, roomId, room);
    } else {
      if (room.envelope && room.envelope.suspect.name === suspect &&
          room.envelope.weapon.name === weapon && room.envelope.place.name === place) {
        if (accuser) {
          io.to(socket.id).emit("accusationResult", {
            message: `¡Tu acusación es correcta!\nFueron ${suspect} con ${weapon} en ${place}.`,
            victorious: true
          });
          socket.to(roomId).emit("accusationResult", {
            message: `¡${accuser.name} ha resuelto el caso!\nFueron ${suspect} con ${weapon} en ${place}.`,
            victorious: true
          });
          io.to(roomId).emit("gameOver", { winner: accuser.name });
        }
      } else {
        io.to(socket.id).emit("accusationResult", {
          message: `Nadie pudo desmentirte, pero tu acusación final es incorrecta.\nHabías dicho: ${suspect}, ${weapon}, ${place}.`,
          victorious: false
        });
        if (accuser) {
          socket.to(roomId).emit("accusationResult", {
            message: `${accuser.name} acusó a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\nNadie pudo desmentirlo, pero falló la solución final.`,
            victorious: false
          });
        }
        advanceTurnAndHandleBots(io, roomId, room);
      }
    }
  });

  // 16. ELEGIR QUÉ CARTA MOSTRAR (cuando quien desmiente tiene más de una que coincide)
  socket.on("cardChosen", ({ roomId, cardName }: { roomId: string; cardName: string }) => {
    const room = rooms[roomId];
    if (!room) return;

    const pending = pendingDisproves.get(roomId);
    if (!pending || pending.disproverSocketId !== socket.id) return;
    if (!pending.options.some(c => c.name === cardName)) return;

    clearTimeout(pending.timeout);
    pendingDisproves.delete(roomId);
    resolveDisprove(io, room, roomId, pending, cardName);
  });
}
