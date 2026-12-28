// ─────────────────────────────────────────────────────────────────────────────
// Constantes del juego. Sin dependencias.
// Recolectadas de: shared/types.ts, server/socketHandlers.ts, server/routes/authRoutes.ts,
// web/src/hooks/useGameSocket.ts y web/src/hooks/useAuth.ts.
// ─────────────────────────────────────────────────────────────────────────────

// ── Turnos ───────────────────────────────────────────────────────────────────

/** Duracion de cada turno. Antes en shared/types.ts y duplicada en server/types.ts. */
export const TURN_DURATION_MS = 60_000;

/** A partir de aca el cronometro avisa (color rojo + sonido). */
export const TURN_WARNING_MS = 5_000;

/** Cada cuanto refresca la cuenta regresiva. */
export const TURN_TICK_MS = 250;

/** Cuanto espera el server a que el jugador elija carta antes de elegir por el. */
export const DISPROVE_CHOICE_TIMEOUT_MS = 20_000;

/** Cuanto queda visible el globo de acusacion sobre el avatar. */
export const ACCUSATION_BUBBLE_MS = 4_000;

/** Pausa antes de que un bot auto-pase su turno. */
export const BOT_TURN_DELAY_MS = 2_000;

// ── Limites de la mesa ───────────────────────────────────────────────────────

export const MAX_PLAYERS = 10;
export const MIN_PLAYERS_TO_START = 2;
export const ROOM_CODE_LENGTH = 4;

/** Minimo de cartas por categoria: 1 para el sobre + al menos 1 para repartir. */
export const MIN_CARDS_PER_TYPE = 2;

// ── Chat ─────────────────────────────────────────────────────────────────────

export const MAX_CHAT_LENGTH = 500;

/** Tope de una imagen de carta ya comprimida (data URL). Mantiene el mazo bajo el límite de socket.io (1 MB). */
export const MAX_CARD_IMAGE_CHARS = 120_000;
/** Lado máximo, en píxeles, al que se reduce la imagen antes de codificarla. */
export const CARD_IMAGE_MAX_SIDE = 240;

/** Mensajes que se guardan en memoria del cliente. */
export const CHAT_HISTORY_LIMIT = 200;

// ── Reglas de cuentas (deben coincidir con server/routes/authRoutes.ts) ──────

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const USERNAME_PATTERN = /^[a-z0-9_]+$/;
export const PASSWORD_MIN_LENGTH = 6;
export const DISPLAY_NAME_MAX_LENGTH = 20;

/** Tamano maximo del avatar (multer: 3 MB). */
export const MAX_AVATAR_BYTES = 3 * 1024 * 1024;

export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif'
] as const;

// ── Claves de almacenamiento ─────────────────────────────────────────────────

export const STORAGE_KEYS = {
  token: 'whoIsTheKillerToken',
  roomId: 'whoIsTheKillerRoomId',
  playerName: 'whoIsTheKillerPlayerName',
  /** La libreta se guarda por mesa + usuario. */
  notebook: (roomId: string, userId: string) => `whoIsTheKillerNotebook:${roomId}:${userId}`
} as const;

// ── Presentacion (valores, no clases CSS: mobile no entiende Tailwind) ───────

/** Paleta para los avatares sin foto. Antes eran clases Tailwind en Avatar.tsx. */
export const AVATAR_COLORS = [
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6'
] as const;

export const CARD_TYPE_ICONS: Record<'suspect' | 'weapon' | 'place', string> = {
  suspect: '🕵️',
  weapon: '🔪',
  place: '📍'
};

export const CARD_TYPE_LABELS_ES: Record<'suspect' | 'weapon' | 'place', string> = {
  suspect: 'Sospechoso',
  weapon: 'Arma',
  place: 'Lugar'
};

/** Plurales explicitos: "Lugar" + "s" daria "Lugars". */
export const CARD_TYPE_LABELS_PLURAL_ES: Record<'suspect' | 'weapon' | 'place', string> = {
  suspect: 'Sospechosos',
  weapon: 'Armas',
  place: 'Lugares'
};
