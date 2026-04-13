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
  isBot?: boolean;
}

export interface Room {
  id: string;
  players: Player[];
  status: 'waiting' | 'playing';
  envelope?: { suspect: Card; weapon: Card; place: Card };
  turnIndex: number;
  startingTurnIndex: number;
  deck: Card[];
}