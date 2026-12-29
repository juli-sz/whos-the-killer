// ─────────────────────────────────────────────────────────────────────────────
// @wtk/shared — punto de entrada unico.
//
// Todo lo que se exporta desde aca es agnostico de plataforma: sirve igual en
// web (Vite), mobile (React Native/Expo) y, para gameEngine/types, en el server.
//
// Reglas de la casa:
//   · nada de CSS ni clases de Tailwind
//   · nada de APIs exclusivas del navegador (localStorage, document, window)
//   · React solo en hooks/
// ─────────────────────────────────────────────────────────────────────────────

// ── Tipos de dominio y puertos de plataforma ─────────────────────────────────
export type {
  Accusation,
  AccusationResult,
  AccusationStarted,
  ActionLog,
  ActionLogType,
  AuthUser,
  BoardLayout,
  BoardRoom,
  Card,
  CardChoicePrompt,
  CardType,
  ClientConfig,
  Envelope,
  GameMode,
  KeyValueStorage,
  LobbyChatMessage,
  Mark,
  MovementState,
  StepDirection,
  NotebookMarks,
  Player,
  Room,
  RoomStatus,
  SoundName,
  SoundPlayer,
  UploadableFile
} from './types';

// ── Motor de reglas (puro) ───────────────────────────────────────────────────
export {
  CLASSIC_LOCKED_CARD_NAMES,
  canDealDeck,
  canDisprove,
  cardsByType,
  createClassicDeck,
  createDefaultDeck,
  dealCards,
  defaultDeck,
  disproveOrder,
  findMatchingCards,
  generateRoomCode,
  groupDeckByType,
  isEnvelopeMatch,
  nextTurnIndex,
  pickEnvelope,
  setupGame,
  shuffleDeck,
  turnRemainingMs
} from './gameEngine/gameRules';
export type { EnvelopeDraw, GameSetup, RandomFn } from './gameEngine/gameRules';

// ── Cliente HTTP ─────────────────────────────────────────────────────────────
export { ApiError, createGameClient } from './api/gameClient';
export type { AuthResponse, GameClient } from './api/gameClient';

// ── Hooks (unico lugar con React) ────────────────────────────────────────────
export { useGame } from './hooks/useGame';
export type { UseGameOptions, UseGameReturn } from './hooks/useGame';
export { useAuth } from './hooks/useAuth';
export type { UseAuthOptions, UseAuthReturn } from './hooks/useAuth';
export { useDetectiveNotebook } from './hooks/useDetectiveNotebook';
export type {
  UseDetectiveNotebookOptions,
  UseDetectiveNotebookReturn
} from './hooks/useDetectiveNotebook';

// ── Utilidades ───────────────────────────────────────────────────────────────
export * from './utils/constants';
export * from './utils/validators';
export * from './utils/formatters';
export * from './utils/helpers';
export { SOUND_NAMES, noopSoundPlayer, safeSoundPlayer } from './utils/sounds';
