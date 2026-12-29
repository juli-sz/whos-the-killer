// ─────────────────────────────────────────────────────────────────────────────
// Tipos de dominio del juego.
// Origen: shared/types.ts (raiz), + `Mark` que vivia en components/DetectiveNotebook.tsx
// y `ActionLog` que vivia en hooks/useGameSocket.ts (ver MIGRATION-AUDIT.md §2).
// Sin dependencias: ni React, ni DOM, ni npm.
// ─────────────────────────────────────────────────────────────────────────────

export type CardType = 'suspect' | 'weapon' | 'place';

export interface Card {
  name: string;
  type: CardType;
  /** Imagen opcional (data URL) del mazo custom. Solo la carga el anfitrión. */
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

export interface Envelope {
  suspect: Card;
  weapon: Card;
  place: Card;
}

export type RoomStatus = 'waiting' | 'playing';

/** Sala del tablero: id estable, nombre visible y letra con la que aparece en la grilla. */
export interface BoardRoom {
  id: string;
  name: string;
  code: string;
}

/**
 * Tablero tal como lo manda el servidor. `grid` tiene una cadena por fila:
 * '#' casilla vacía, '.' pasillo, o la letra de una sala (ver `rooms`).
 */
export interface BoardLayout {
  cols: number;
  rows: number;
  grid: string[];
  rooms: BoardRoom[];
  /** Puntos de partida como [columna, fila]. */
  starts: [number, number][];
  /** Pasadizos: id de sala de origen → id de sala de destino. */
  passages: Record<string, string>;
}

/** Estado del movimiento del turno actual (lo calcula el servidor). */
export interface MovementState {
  /** 'roll': falta tirar el dado o usar pasadizo. 'move': elegir destino. 'done': ya se movió. */
  phase: 'roll' | 'move' | 'done';
  roll: number | null;
  /** Claves de destino válidas: "c:col,row" para casillas o "r:id" para salas. */
  reachable: string[];
  /** Caminando paso a paso: pasos que faltan y posiciones ya pisadas (la primera es el origen). */
  left?: number;
  path?: string[];
}

export type StepDirection = 'up' | 'down' | 'left' | 'right';

/** 'cartas': deducciones con las cartas, sin tablero. 'tablero': peones, dados y deducción desde una sala. */
export type GameMode = 'cartas' | 'tablero';

export interface Room {
  id: string;
  /** Ausente en mesas viejas: se trata como 'tablero'. */
  mode?: GameMode;
  players: Player[];
  status: string;
  envelope?: Envelope;
  turnIndex: number;
  deck: Card[];
  turnStartedAt: number;
  turnDurationMs: number;
  /** Tablero y posiciones de los peones. Ausentes en mesas viejas. */
  board?: BoardLayout;
  pawns?: Record<string, string>;
  movement?: MovementState;
  /** Jugadores que fallaron la acusación final: no juegan turnos. */
  eliminated?: string[];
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

/** Una acusacion/sugerencia completa (los 3 slots elegidos). */
export interface Accusation {
  suspect: string;
  weapon: string;
  place: string;
}

// ── Libreta de pistas ────────────────────────────────────────────────────────

/** Estado de una carta en la libreta. Antes vivia dentro del componente web. */
export type Mark = 'none' | 'cross' | 'check';

export type NotebookMarks = Record<string, Mark>;

// ── Registro de acciones (historial de acusaciones) ──────────────────────────

export type ActionLogType = 'info' | 'success';

/** Antes vivia dentro de hooks/useGameSocket.ts. */
export interface ActionLog {
  id: number;
  text: string;
  type: ActionLogType;
}

// ─────────────────────────────────────────────────────────────────────────────
// Puertos de plataforma
//
// shared/ nunca toca APIs de un entorno concreto. Cada app inyecta su
// implementacion:
//   web    → localStorage / <input type="file"> / new Audio()
//   mobile → expo-secure-store o AsyncStorage / expo-image-picker / expo-av
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Almacenamiento clave-valor asincronico.
 *
 * Es async a proposito: AsyncStorage y expo-secure-store lo son. La web
 * envuelve localStorage en promesas ya resueltas.
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Archivo subible, agnostico de plataforma.
 * En web es un `File` del DOM; en React Native, `{ uri, name, type }`.
 */
export type UploadableFile = Blob | { uri: string; name: string; type: string };

export type SoundName = 'turnStart' | 'cardFlip' | 'accusation' | 'roleReveal' | 'timerWarning';

export type SoundPlayer = (name: SoundName) => void;

/** Config de red que cada app resuelve a su manera (Vite env vs app.config de Expo). */
export interface ClientConfig {
  /** Origen del backend, sin barra final. Ej: "http://localhost:3002" */
  baseUrl: string;
}
