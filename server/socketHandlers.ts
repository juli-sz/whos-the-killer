import { Server, Socket } from 'socket.io';
import { rooms, defaultDeck } from './store.js';
import { dealAndBroadcastGame } from './game.js';
import type { Player, Room } from './types.js';

// FUNCIÓN AUXILIAR: Pasa el turno, y si cae en un bot, lo auto-pasa después de 2 segundos
function advanceTurnAndHandleBots(io: Server, roomId: string, room: Room) {
  room.turnIndex = (room.turnIndex + 1) % room.players.length;
  io.to(roomId).emit("roomUpdated", room);

  const currentPlayer = room.players[room.turnIndex];
  if (currentPlayer?.isBot) {
    setTimeout(() => {
      if (room.status === 'playing' && room.players[room.turnIndex]?.id === currentPlayer.id) {
        advanceTurnAndHandleBots(io, roomId, room);
      }
    }, 2000);
  }
}

export function registerSocketHandlers(io: Server, socket: Socket) {
  console.log(`Usuario conectado: ${socket.id}`);

  // 1. CREAR MESA
  socket.on("createRoom", ({ playerName, userId }, callback) => {
    const roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    const persistentId = userId || Math.random().toString(36).substring(2, 10);
    
    const newPlayer: Player = { 
      id: persistentId, 
      socketId: socket.id, 
      name: playerName, 
      isHost: true, 
      cards: [],
      connected: true
    };
    
    rooms[roomId] = {
      id: roomId,
      players: [newPlayer],
      status: 'waiting',
      turnIndex: 0,
      startingTurnIndex: -1,
      deck: [...defaultDeck]
    };

    socket.join(roomId);
    callback({ room: rooms[roomId], userId: persistentId });
    console.log(`${playerName} creó la mesa ${roomId}`);
  });

  // 2. UNIRSE A MESA
  socket.on("joinRoom", ({ playerName, roomId, userId }, callback) => {
    const room = rooms[roomId];
    if (!room) return callback({ error: "La mesa no existe." });

    const existingPlayer = room.players.find(p => p.id === userId || p.name === playerName);

    if (existingPlayer) {
      existingPlayer.socketId = socket.id; 
      existingPlayer.connected = true;     
      socket.join(roomId);

      if (room.status === 'playing') {
        const safeRoomInfo = {
          id: room.id,
          status: room.status,
          turnIndex: room.turnIndex,
          players: room.players.map(pl => ({ id: pl.id, name: pl.name, isHost: pl.isHost, connected: pl.connected, isBot: pl.isBot })),
          deck: room.deck
        };
        socket.emit("gameStarted", { room: safeRoomInfo, myCards: existingPlayer.cards });
      }

      io.to(roomId).emit("roomUpdated", room);
      console.log(`${existingPlayer.name} se RECONECTÓ a la mesa ${roomId}`);
      return callback({ room, userId: existingPlayer.id });
    }

    if (room.status !== 'waiting') return callback({ error: "La partida ya empezó." });

    const persistentId = userId || Math.random().toString(36).substring(2, 10);
    const newPlayer: Player = { 
      id: persistentId, 
      socketId: socket.id, 
      name: playerName, 
      isHost: false, 
      cards: [],
      connected: true 
    };
    
    room.players.push(newPlayer);
    socket.join(roomId);

    io.to(roomId).emit("roomUpdated", room);
    callback({ room, userId: persistentId });
    console.log(`${playerName} se unió a la mesa ${roomId}`);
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
        io.to(roomId).emit("roomUpdated", room);
      }
    }
  });

  socket.on("removeBot", ({ roomId, botId }) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        room.players = room.players.filter(p => p.id !== botId);
        io.to(roomId).emit("roomUpdated", room);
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
          io.to(roomId).emit("roomUpdated", room);
        }
      }
    }
  });

  // 5. CHAT DEL LOBBY
  socket.on("lobbyChat", ({ roomId, text }: { roomId: string; text: string }) => {
    const room = rooms[roomId];
    if (!room || room.status !== "waiting") return;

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
        io.to(roomId).emit("roomUpdated", room);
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
        room.deck = newDeck;
        io.to(roomId).emit("roomUpdated", room);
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
          setTimeout(() => {
            if (room.status === 'playing' && room.players[room.turnIndex]?.id === startingPlayer.id) {
              advanceTurnAndHandleBots(io, roomId, room);
            }
          }, 2000);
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
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;
        dealAndBroadcastGame(io, roomId, room);

        const startingPlayer = room.players[room.turnIndex];
        if (startingPlayer?.isBot) {
          setTimeout(() => {
            if (room.status === 'playing' && room.players[room.turnIndex]?.id === startingPlayer.id) {
              advanceTurnAndHandleBots(io, roomId, room);
            }
          }, 2000);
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
        room.status = 'waiting';
        delete room.envelope;
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;
        
        room.players.forEach(p => p.cards = []);
        io.to(roomId).emit("roomUpdated", room);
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

  // 12. HACER ACUSACIÓN / SUGERENCIA
  socket.on("makeAccusation", ({ roomId, suspect, weapon, place }) => {
    const room = rooms[roomId];
    if (!room || room.status !== "playing") return;

    const accuserIndex = room.players.findIndex(p => p.socketId === socket.id);
    if (accuserIndex === -1) return;

    const turnPlayer = room.players[room.turnIndex];
    if (!turnPlayer || turnPlayer.socketId !== socket.id) return;

    const accuser = room.players[accuserIndex];
    let disproved = false;
    let disprovedBy = "";
    let disprovedById = ""; 
    let cardShown = "";

    for (let i = 1; i < room.players.length; i++) {
      const nextPlayerIndex = (accuserIndex + i) % room.players.length;
      const playerToCheck = room.players[nextPlayerIndex];
      if (!playerToCheck) continue;
      
      const match = playerToCheck.cards.find(c => 
        c.name === suspect || c.name === weapon || c.name === place
      );

      if (match) {
        disproved = true;
        disprovedBy = playerToCheck.name;
        disprovedById = playerToCheck.socketId; 
        cardShown = match.name;
        break; 
      }
    }

    if (disproved) {
      room.players.forEach(p => {
        if (p.socketId === socket.id) {
          io.to(p.socketId).emit("accusationResult", {
            message: `Preguntaste por:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n❌ ${disprovedBy} desmintió tu teoría mostrándote: ${cardShown}`,
            victorious: false
          });
        } else if (p.socketId === disprovedById) {
          io.to(p.socketId).emit("accusationResult", {
            message: `${accuser?.name} sugirió a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n👁️ Fuiste tú quien lo desmintió mostrándole: ${cardShown}`,
            victorious: false
          });
        } else {
          io.to(p.socketId).emit("accusationResult", {
            message: `${accuser?.name} sugirió a:\n🕵️ ${suspect} | 🔪 ${weapon} | 📍 ${place}\n\n❌ ${disprovedBy} lo desmintió.`,
            victorious: false
          });
        }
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
}