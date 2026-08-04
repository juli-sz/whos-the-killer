// ─────────────────────────────────────────────────────────────────────────────
// Helpers puros. Sin React, sin DOM.
// Varios estaban escondidos dentro de componentes web (ver MIGRATION-AUDIT.md §5).
// ─────────────────────────────────────────────────────────────────────────────

import type { Card, NotebookMarks, Player } from '../types';
import { AVATAR_COLORS } from './constants';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// ── Avatares ─────────────────────────────────────────────────────────────────

/** Iniciales para el avatar sin foto. Antes estaba en components/Avatar.tsx. */
export function initialsFor(name: string): string {
  const clean = name.trim();
  if (!clean) return '??';
  return clean.slice(0, 2).toUpperCase();
}

/**
 * Hash estable nombre → color, para que el mismo jugador tenga el mismo color
 * en web y en mobile. Antes devolvia clases Tailwind (inservibles en RN); ahora
 * devuelve un hex.
 */
export function avatarColorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index] ?? AVATAR_COLORS[0];
}

/**
 * Convierte una ruta relativa del backend (`/uploads/x.png`) en absoluta.
 * Antes vivia en api.ts leyendo un `API_BASE` global; ahora recibe la base.
 */
export function resolveAssetUrl(baseUrl: string, assetPath: string | null | undefined): string | null {
  if (!assetPath) return null;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const base = baseUrl.replace(/\/$/, '');
  const path = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${base}${path}`;
}

// ── Geometria de la mesa ─────────────────────────────────────────────────────

export interface SeatPosition {
  /** Porcentaje horizontal (0-100) respecto del contenedor. */
  xPercent: number;
  /** Porcentaje vertical (0-100) respecto del contenedor. */
  yPercent: number;
  /** Angulo en radianes, por si la plataforma quiere rotar el asiento. */
  angle: number;
}

/**
 * Reparte N asientos sobre una elipse. Es la matematica que hoy vive inline en
 * components/board/OvalTable.tsx; sirve igual para RN (que posiciona con
 * porcentajes o con valores absolutos calculados).
 */
export function seatPosition(
  index: number,
  total: number,
  radiusXPercent = 47,
  radiusYPercent = 45
): SeatPosition {
  const safeTotal = Math.max(1, total);
  // -PI/2 arranca arriba y avanza en sentido horario.
  const angle = (index / safeTotal) * 2 * Math.PI - Math.PI / 2;
  return {
    xPercent: 50 + radiusXPercent * Math.cos(angle),
    yPercent: 50 + radiusYPercent * Math.sin(angle),
    angle
  };
}

// ── Consultas sobre jugadores / mesa ─────────────────────────────────────────

export function findPlayer(players: Player[], playerId: string): Player | undefined {
  return players.find(p => p.id === playerId);
}

export function currentTurnPlayer(players: Player[], turnIndex: number): Player | undefined {
  return players[turnIndex];
}

export function isPlayersTurn(players: Player[], turnIndex: number, playerId: string): boolean {
  return players[turnIndex]?.id === playerId;
}

export function isHost(players: Player[], playerId: string): boolean {
  return Boolean(players.find(p => p.id === playerId && p.isHost));
}

/** Desconectado de verdad (los bots nunca cuentan como desconectados). */
export function isOffline(player: Player): boolean {
  return !player.connected && !player.isBot;
}

// ── Cartas / libreta ─────────────────────────────────────────────────────────

export function isCardOwned(myCards: Card[], cardName: string): boolean {
  return myCards.some(c => c.name === cardName);
}

/** Descartada = tachada en la libreta. Las propias se consideran tachadas siempre. */
export function isCardDiscarded(marks: NotebookMarks, myCards: Card[], cardName: string): boolean {
  if (isCardOwned(myCards, cardName)) return true;
  return marks[cardName] === 'cross';
}

/** Cicla el estado de una carta en la libreta: none → cross → check → none. */
export function nextMark(current: NotebookMarks[string] | undefined): 'none' | 'cross' | 'check' {
  if (current === 'none' || current === undefined) return 'cross';
  if (current === 'cross') return 'check';
  return 'none';
}

/** Genera un id incremental y unico para los logs, sin colisionar en el mismo ms. */
export function createIdGenerator(): () => number {
  let last = 0;
  return () => {
    const now = Date.now();
    last = now > last ? now : last + 1;
    return last;
  };
}
