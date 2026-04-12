import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const clientDist = existsSync(path.resolve(__dirname, '../../client/dist'))
  ? path.resolve(__dirname, '../../client/dist')
  : path.resolve(__dirname, '../client/dist');

function resolveCorsOrigin(): boolean | string | (string | RegExp)[] {
  const raw = process.env.CLIENT_ORIGIN;
  if (raw) {
    return raw.split(',').map(s => s.trim());
  }
  if (isProd) {
    return true;
  }
  return ['http://localhost:5173', 'http://127.0.0.1:5173'];
}

const corsOrigin = resolveCorsOrigin();

type CardType = 'suspect' | 'weapon' | 'place';

interface Card {
  name: string;
  type: CardType;
}

interface Player {
  id: string;         
  socketId: string;   
  name: string;
  isHost: boolean;
  cards: Card[];
  connected: boolean; 
}

interface Room {
  id: string;
  players: Player[];
  status: 'waiting' | 'playing';
  envelope?: { suspect: Card; weapon: Card; place: Card };
  turnIndex: number;
  startingTurnIndex: number; // NUEVO: Para recordar a quién le toca empezar
  deck: Card[];
}

const deck: Card[] = [
  { name: 'El Mochilero', type: 'suspect' }, { name: 'La Azafata', type: 'suspect' },
  { name: 'El Guía Turístico', type: 'suspect' }, { name: 'El Piloto', type: 'suspect' },
  { name: 'El Recepcionista', type: 'suspect' }, { name: 'El Influencer', type: 'suspect' },

  { name: 'Palo de Selfie', type: 'weapon' }, { name: 'Pasaporte Falso', type: 'weapon' },
  { name: 'Café Envenenado', type: 'weapon' }, { name: 'Candado de Valija', type: 'weapon' },
  { name: 'Souvenir Pesado', type: 'weapon' }, { name: 'Almohada de Cuello', type: 'weapon' },

  { name: 'Aeropuerto', type: 'place' }, { name: 'Habitación de Hotel', type: 'place' },
  { name: 'Ruinas Antiguas', type: 'place' }, { name: 'Playa', type: 'place' },
  { name: 'Mercado Callejero', type: 'place' }, { name: 'Museo', type: 'place' },
  { name: 'Tren Nocturno', type: 'place' }, { name: 'Restaurante', type: 'place' },
  { name: 'Aduana', type: 'place' },
];

const app = express();
app.use(cors({ origin: corsOrigin }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  }
});

app.get('/api/health', (_req, res) => {
  res.status(200).send('ok');
});

if (isProd) {
  app.use(express.static(clientDist));
  app.get('{*any}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

function shuffleDeck(array: Card[]): Card[] {
  const newArray: Card[] = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j]!, newArray[i]!];
  }
  return newArray;
}

const rooms: Record<string, Room> = {};

function dealAndBroadcastGame(io: Server, roomId: string, room: Room) {
  room.status = 'playing';

  let suspects = shuffleDeck(room.deck.filter(c => c.type === 'suspect'));
  let weapons = shuffleDeck(room.deck.filter(c => c.type === 'weapon'));
  let places = shuffleDeck(room.deck.filter(c => c.type === 'place'));

  const suspectCard = suspects.pop();
  const weaponCard = weapons.pop();
  const placeCard = places.pop();

  if (!suspectCard || !weaponCard || !placeCard) {
    return;
  }

  room.envelope = {
    suspect: suspectCard,
    weapon: weaponCard,
    place: placeCard
  };
  console.log(`[SECRETO] Mesa ${roomId}: Asesino es ${room.envelope.suspect.name} con ${room.envelope.weapon.name} en ${room.envelope.place.name}`);

  let remainingCards = shuffleDeck([...suspects, ...weapons, ...places]);

  room.players.forEach(p => p.cards = []);

  let currentPlayerIndex = 0;
  remainingCards.forEach(card => {
    const player = room.players[currentPlayerIndex];
    if (player) {
      player.cards.push(card);
    }
    currentPlayerIndex = (currentPlayerIndex + 1) % room.players.length;
  });

  room.players.forEach(p => {
    const safeRoomInfo = {
      id: room.id,
      status: room.status,
      turnIndex: room.turnIndex,
      players: room.players.map(pl => ({ id: pl.id, name: pl.name, isHost: pl.isHost, connected: pl.connected })),
      deck: room.deck 
    };

    io.to(p.socketId).emit("gameStarted", {
      room: safeRoomInfo,
      myCards: p.cards
    });
  });
}

io.on("connection", (socket) => {
  console.log(`Usuario conectado: ${socket.id}`);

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
      startingTurnIndex: -1, // -1 significa que la mesa acaba de crearse y nunca se jugó
      deck: [...deck]
    };

    socket.join(roomId);
    
    callback({ room: rooms[roomId], userId: persistentId });
    console.log(`${playerName} creó la mesa ${roomId}`);
  });

  socket.on("joinRoom", ({ playerName, roomId, userId }, callback) => {
    const room = rooms[roomId];

    if (!room) {
      return callback({ error: "La mesa no existe." });
    }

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
          players: room.players.map(pl => ({ id: pl.id, name: pl.name, isHost: pl.isHost, connected: pl.connected })),
          deck: room.deck
        };
        socket.emit("gameStarted", { room: safeRoomInfo, myCards: existingPlayer.cards });
      }

      io.to(roomId).emit("roomUpdated", room);
      console.log(`${existingPlayer.name} se RECONECTÓ a la mesa ${roomId}`);
      return callback({ room, userId: existingPlayer.id });
    }

    if (room.status !== 'waiting') {
      return callback({ error: "La partida ya empezó." });
    }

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

  socket.on("startGame", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'waiting') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        // LÓGICA DE ROTACIÓN: Si es la primera partida, elegimos a alguien al azar.
        if (room.startingTurnIndex === -1) {
          room.startingTurnIndex = Math.floor(Math.random() * room.players.length);
        }
        room.turnIndex = room.startingTurnIndex;
        dealAndBroadcastGame(io, roomId, room);
      }
    }
  });

  socket.on("restartGame", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        // LÓGICA DE ROTACIÓN: Pasamos el turno inicial a la siguiente persona
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;
        dealAndBroadcastGame(io, roomId, room);
      }
    }
  });

  socket.on("returnToLobby", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const player = room.players.find(p => p.socketId === socket.id);
      if (player && player.isHost) {
        room.status = 'waiting';
        delete room.envelope;
        // LÓGICA DE ROTACIÓN: Preparamos el turno por si le dan a Iniciar desde el lobby
        room.startingTurnIndex = (room.startingTurnIndex + 1) % room.players.length;
        room.turnIndex = room.startingTurnIndex;
        
        room.players.forEach(p => {
          p.cards = [];
        });
        io.to(roomId).emit("roomUpdated", room);
      }
    }
  });

  socket.on("nextTurn", (roomId) => {
    const room = rooms[roomId];
    if (room && room.status === 'playing') {
      const currentPlayer = room.players[room.turnIndex];
      if (currentPlayer && currentPlayer.socketId === socket.id) {
        room.turnIndex = (room.turnIndex + 1) % room.players.length;
        
        io.to(roomId).emit("roomUpdated", room);
        const nextPlayer = room.players[room.turnIndex];
        if (nextPlayer) {
          console.log(`Turno cambiado en mesa ${roomId}. Ahora es de: ${nextPlayer.name}`);
        }
      }
    }
  });

  socket.on("makeAccusation", ({ roomId, suspect, weapon, place }) => {
    const room = rooms[roomId];
    if (!room || room.status !== "playing") return;

    const accuserIndex = room.players.findIndex(p => p.socketId === socket.id);
    if (accuserIndex === -1) return;

    const turnPlayer = room.players[room.turnIndex];
    if (!turnPlayer || turnPlayer.socketId !== socket.id) return;

    const accuser = room.players[accuserIndex];
    console.log(`[ACUSACIÓN] ${accuser?.name || socket.id} en sala ${roomId}: sospechoso=${suspect}, arma=${weapon}, lugar=${place}`);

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

    const passTurnAfterFailedAccusation = () => {
      room.turnIndex = (room.turnIndex + 1) % room.players.length;
      io.to(roomId).emit("roomUpdated", room);
    };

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
      passTurnAfterFailedAccusation();
    } else {
      if (room.envelope && room.envelope.suspect.name === suspect && 
          room.envelope.weapon.name === weapon && 
          room.envelope.place.name === place) {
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
        passTurnAfterFailedAccusation();
      }
    }
  });
});

const DEFAULT_PORT = isProd ? 3001 : 3002;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;

httpServer.listen(PORT, () => {
  console.log(`Servidor corriendo en el puerto ${PORT}${isProd ? ' (sirviendo el front desde client/dist)' : ''}`);
});