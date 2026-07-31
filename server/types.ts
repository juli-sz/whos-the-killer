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
  isBot?: boolean;
  avatarUrl?: string | null;
}

export interface Room {
  id: string;
  players: Player[];
  status: 'waiting' | 'playing';
  envelope?: { suspect: Card; weapon: Card; place: Card };
  turnIndex: number;
  startingTurnIndex: number;
  deck: Card[];
  turnStartedAt: number;
  turnDurationMs: number;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Attached to each socket by the JWT handshake middleware in index.ts */
export interface SocketData {
  user: AuthUser;
}