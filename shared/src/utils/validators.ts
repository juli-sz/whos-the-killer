// ─────────────────────────────────────────────────────────────────────────────
// Validaciones puras. Sin React, sin DOM.
// Replican las reglas de server/routes/authRoutes.ts para poder validar en el
// cliente antes de mandar el request (el server sigue siendo la autoridad).
// ─────────────────────────────────────────────────────────────────────────────

import type { Accusation, Card } from '../types';
import {
  DISPLAY_NAME_MAX_LENGTH,
  MAX_AVATAR_BYTES,
  MAX_CHAT_LENGTH,
  MAX_PLAYERS,
  MIN_CARDS_PER_TYPE,
  MIN_PLAYERS_TO_START,
  PASSWORD_MIN_LENGTH,
  ROOM_CODE_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  USERNAME_PATTERN
} from './constants';

export interface ValidationResult {
  valid: boolean;
  /** Mensaje listo para mostrar (en espanol, como el resto de la app). */
  error?: string;
}

const ok: ValidationResult = { valid: true };
const fail = (error: string): ValidationResult => ({ valid: false, error });

// ── Cuentas ──────────────────────────────────────────────────────────────────

/** Normaliza el usuario igual que el server (trim + minusculas). */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function validateUsername(username: string): ValidationResult {
  const clean = normalizeUsername(username);
  if (clean.length < USERNAME_MIN_LENGTH || clean.length > USERNAME_MAX_LENGTH) {
    return fail(`El usuario debe tener ${USERNAME_MIN_LENGTH}-${USERNAME_MAX_LENGTH} caracteres`);
  }
  if (!USERNAME_PATTERN.test(clean)) {
    return fail('El usuario solo admite letras, numeros y _');
  }
  return ok;
}

export function validatePassword(password: string): ValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return fail(`La contrasena debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`);
  }
  return ok;
}

export function validateDisplayName(displayName: string): ValidationResult {
  const clean = displayName.trim();
  if (!clean) return fail('El nombre de detective no puede estar vacio');
  if (clean.length > DISPLAY_NAME_MAX_LENGTH) {
    return fail(`El nombre no puede superar ${DISPLAY_NAME_MAX_LENGTH} caracteres`);
  }
  return ok;
}

export function validateRegistration(
  username: string,
  password: string,
  displayName: string
): ValidationResult {
  const checks = [
    validateUsername(username),
    validatePassword(password),
    validateDisplayName(displayName)
  ];
  return checks.find(c => !c.valid) ?? ok;
}

export function validateAvatarSize(bytes: number): ValidationResult {
  if (bytes > MAX_AVATAR_BYTES) {
    return fail(`La imagen no puede superar ${Math.round(MAX_AVATAR_BYTES / 1024 / 1024)} MB`);
  }
  return ok;
}

// ── Mesa ─────────────────────────────────────────────────────────────────────

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function validateRoomCode(code: string): ValidationResult {
  const clean = normalizeRoomCode(code);
  if (clean.length !== ROOM_CODE_LENGTH) {
    return fail(`El codigo debe tener ${ROOM_CODE_LENGTH} caracteres`);
  }
  if (!/^[A-Z0-9]+$/.test(clean)) {
    return fail('El codigo solo admite letras y numeros');
  }
  return ok;
}

export function validateChatMessage(text: string): ValidationResult {
  const clean = text.trim();
  if (!clean) return fail('El mensaje esta vacio');
  if (clean.length > MAX_CHAT_LENGTH) {
    return fail(`El mensaje no puede superar ${MAX_CHAT_LENGTH} caracteres`);
  }
  return ok;
}

export function validatePlayerCount(count: number): ValidationResult {
  if (count < MIN_PLAYERS_TO_START) {
    return fail(`Hacen falta al menos ${MIN_PLAYERS_TO_START} jugadores`);
  }
  if (count > MAX_PLAYERS) {
    return fail(`La mesa admite hasta ${MAX_PLAYERS} jugadores`);
  }
  return ok;
}

// ── Mazo y acusaciones ───────────────────────────────────────────────────────

/**
 * Un mazo es jugable si cada categoria tiene suficientes cartas: una va al
 * sobre y tiene que quedar al menos una para repartir.
 */
export function validateDeck(deck: Card[]): ValidationResult {
  const labels = { suspect: 'sospechosos', weapon: 'armas', place: 'lugares' } as const;
  for (const type of ['suspect', 'weapon', 'place'] as const) {
    const count = deck.filter(c => c.type === type).length;
    if (count < MIN_CARDS_PER_TYPE) {
      return fail(`El mazo necesita al menos ${MIN_CARDS_PER_TYPE} ${labels[type]}`);
    }
  }
  const names = deck.map(c => c.name.trim());
  if (names.some(n => !n)) return fail('Hay cartas sin nombre');
  if (new Set(names).size !== names.length) return fail('Hay cartas con nombres repetidos');
  return ok;
}

/** Los 3 slots (sospechoso / arma / lugar) deben estar completos. */
export function isAccusationComplete(selection: Partial<Accusation>): boolean {
  return Boolean(selection.suspect && selection.weapon && selection.place);
}

export function validateAccusation(selection: Partial<Accusation>): ValidationResult {
  if (!isAccusationComplete(selection)) {
    return fail('Debes elegir sospechoso, arma y lugar');
  }
  return ok;
}
