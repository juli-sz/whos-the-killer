import { Server } from 'socket.io';
import type { Room, Card } from './types.js';
import { TURN_DURATION_MS } from './types.js';

export function shuffleDeck(array: Card[]): Card[] {
  const newArray: Card[] = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j]!, newArray[i]!];
  }
  return newArray;
}

/** Vista de la mesa segura para enviar al cliente (sin envelope ni cartas ajenas) */
export function buildSafeRoomInfo(room: Room) {
  return {
    id: room.id,
    status: room.status,
    turnIndex: room.turnIndex,
    turnStartedAt: room.turnStartedAt,
    turnDurationMs: room.turnDurationMs,
    players: room.players.map(pl => ({ id: pl.id, name: pl.name, isHost: pl.isHost, connected: pl.connected, isBot: pl.isBot, avatarUrl: pl.avatarUrl })),
    deck: room.deck
  };
}

export function dealAndBroadcastGame(io: Server, roomId: string, room: Room) {
  room.status = 'playing';
  room.turnStartedAt = Date.now();
  room.turnDurationMs = TURN_DURATION_MS;

  let suspects = shuffleDeck(room.deck.filter(c => c.type === 'suspect'));
  let weapons = shuffleDeck(room.deck.filter(c => c.type === 'weapon'));
  let places = shuffleDeck(room.deck.filter(c => c.type === 'place'));

  const suspectCard = suspects.pop();
  const weaponCard = weapons.pop();
  const placeCard = places.pop();

  if (!suspectCard || !weaponCard || !placeCard) return;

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

  const safeRoomInfo = buildSafeRoomInfo(room);
  room.players.forEach(p => {
    io.to(p.socketId).emit("gameStarted", {
      room: safeRoomInfo,
      myCards: p.cards
    });
  });
}