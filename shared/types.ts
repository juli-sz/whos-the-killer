export type CardType = 'suspect' | 'weapon' | 'place';

export const TURN_DURATION_MS = 60_000;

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
  avatarUrl?: string | null;
}

export interface Room {
  id: string;
  players: Player[];
  status: string;
  envelope?: { suspect: Card; weapon: Card; place: Card };
  turnIndex: number;
  deck: Card[]; // <--- ¡NUEVO! Cada mesa tiene su propio mazo
  turnStartedAt: number;
  turnDurationMs: number;
}

export interface LobbyChatMessage {
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface AccusationStarted {
  accuserId: string;
  suspect: string;
  weapon: string;
  place: string;
}

export interface AccusationResult {
  message: string;
  victorious: boolean;
  revealedCard?: string;
}

export interface CardChoicePrompt {
  accuserName: string;
  suspect: string;
  weapon: string;
  place: string;
  options: Card[];
}