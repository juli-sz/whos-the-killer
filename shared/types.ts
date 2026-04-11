// shared/types.ts

export type CardType = 'suspect' | 'weapon' | 'place';

export interface Card {
  name: string;
  type: CardType;
  photoUrl?: string;
  color?: string; // Opcional, para futuras mejoras
}

export interface Player {
  id: string;
  socketId: string;
  name: string;
  isHost: boolean;
  cards: Card[];
  connected: boolean;
}

export interface Room {
  id: string;
  players: Player[];
  status: string;
  envelope?: { suspect: Card; weapon: Card; place: Card }; 
  turnIndex: number; 
}

export interface LobbyChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}