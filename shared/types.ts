export type CardType = 'suspect' | 'weapon' | 'place';

export interface Card {
  name: string;
  type: CardType;
}

export interface Player {
  id: string;
  socketId: string;
  name: string;
  isHost: boolean;
  cards: Card[];
  connected: boolean;
  isBot?: boolean; // <-- Nueva Prop para identificar bots
}

export interface Room {
  id: string;
  players: Player[];
  status: string;
  envelope?: { suspect: Card; weapon: Card; place: Card }; 
  turnIndex: number; 
  deck: Card[]; // <--- ¡NUEVO! Cada mesa tiene su propio mazo
}

export interface LobbyChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}