import { Server } from 'socket.io';
import type { Room, Card } from './types.js';

export function shuffleDeck(array: Card[]): Card[] {
  const newArray: Card[] = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j]!, newArray[i]!];
  }
  return newArray;
}

export function dealAndBroadcastGame(io: Server, roomId: string, room: Room) {
  room.status = 'playing';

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