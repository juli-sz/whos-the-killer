import { Server } from 'socket.io';
import type { Room, Card, MovementState } from './types.js';
import { cluedoDeck } from './store.js';
import { TURN_DURATION_MS } from './types.js';
import { BOARD_LAYOUT, startKeyFor } from './board.js';

export function shuffleDeck(array: Card[]): Card[] {
  const newArray: Card[] = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j]!, newArray[i]!];
  }
  return newArray;
}

/** Estado de movimiento al comienzo de un turno: falta tirar el dado (en modo cartas no hay movimiento). */
export function freshMovement(room?: Room): MovementState {
  if (room && room.mode === 'cartas') return { phase: 'done', roll: null, reachable: [] };
  return { phase: 'roll', roll: null, reachable: [] };
}

/** Mazo que se reparte: en modo tablero es fijo (Cluedo); en cartas, el que eligió el anfitrión. */
export function deckFor(room: Room): Card[] {
  return room.mode === 'tablero' ? cluedoDeck : room.deck;
}

/**
 * Vista de la mesa segura para enviar al cliente. Nunca lleva el sobre, las
 * cartas de los demás ni el socketId: el servidor la usa para TODAS las
 * emisiones (roomUpdated y callbacks), no solo para gameStarted.
 */
export function buildSafeRoomInfo(room: Room) {
  return {
    id: room.id,
    status: room.status,
    turnIndex: room.turnIndex,
    turnStartedAt: room.turnStartedAt,
    turnDurationMs: room.turnDurationMs,
    players: room.players.map(pl => ({ id: pl.id, name: pl.name, isHost: pl.isHost, connected: pl.connected, isBot: pl.isBot, avatarUrl: pl.avatarUrl })),
    mode: room.mode,
    deck: deckFor(room),
    board: BOARD_LAYOUT,
    pawns: room.pawns,
    movement: room.movement,
    eliminated: room.eliminated ?? []
  };
}

export function dealAndBroadcastGame(io: Server, roomId: string, room: Room) {
  room.status = 'playing';
  room.turnStartedAt = Date.now();
  room.turnDurationMs = TURN_DURATION_MS;
  room.movement = freshMovement(room);
  room.eliminated = [];

  // Cada jugador arranca en un punto de partida distinto (cicla si hay más jugadores que puntos).
  // En modo cartas no hay tablero, así que no hay peones.
  room.pawns = {};
  if (room.mode === 'tablero') {
    room.players.forEach((p, index) => {
      room.pawns[p.id] = startKeyFor(index);
    });
  }

  const deck = deckFor(room);
  let suspects = shuffleDeck(deck.filter(c => c.type === 'suspect'));
  let weapons = shuffleDeck(deck.filter(c => c.type === 'weapon'));
  let places = shuffleDeck(deck.filter(c => c.type === 'place'));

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
