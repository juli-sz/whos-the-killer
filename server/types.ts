export type CardType = 'suspect' | 'weapon' | 'place';

export const TURN_DURATION_MS = 60_000;

export interface Card {
  name: string;
  type: CardType;
  image?: string;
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

/**
 * Movimiento del turno actual. 'roll': falta tirar el dado (o usar pasadizo).
 * 'move': ya se tiró; hay que elegir uno de `reachable`. 'done': ya se movió.
 */
export interface MovementState {
  phase: 'roll' | 'move' | 'done';
  roll: number | null;
  reachable: string[];
  /** Caminando paso a paso: pasos que faltan y posiciones ya pisadas. */
  left?: number;
  path?: string[];
}

/** 'cartas': sin tablero, deducciones con las cartas. 'tablero': peones, dados y deducción desde una sala. */
export type GameMode = 'cartas' | 'tablero';

export interface Room {
  id: string;
  mode: GameMode;
  players: Player[];
  status: 'waiting' | 'playing';
  envelope?: { suspect: Card; weapon: Card; place: Card };
  turnIndex: number;
  startingTurnIndex: number;
  deck: Card[];
  turnStartedAt: number;
  turnDurationMs: number;
  /** Posición de cada peón, por id de jugador (ver server/board.ts). */
  pawns: Record<string, string>;
  movement: MovementState;
  /** Jugadores que fallaron la acusación final: no juegan turnos. */
  eliminated?: string[];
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