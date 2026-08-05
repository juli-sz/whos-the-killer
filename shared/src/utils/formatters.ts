// ─────────────────────────────────────────────────────────────────────────────
// Formateo de texto para la UI. Devuelve strings, nunca JSX ni clases CSS,
// asi sirve igual en web y en mobile.
// ─────────────────────────────────────────────────────────────────────────────

import type { Accusation, ActionLog, Card, LobbyChatMessage, Player } from '../types';
import { CARD_TYPE_ICONS, CARD_TYPE_LABELS_ES } from './constants';

/** Segundos que faltan, redondeados hacia arriba (lo que muestra el cronometro). */
export function formatTurnSeconds(remainingMs: number): number {
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

/** mm:ss para cronometros largos. */
export function formatClock(remainingMs: number): string {
  const total = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Hora local corta para el chat. */
export function formatChatTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "🕵️ El Piloto | 🔪 Palo de Selfie | 📍 Museo" */
export function formatAccusationLine(accusation: Accusation): string {
  return [
    `${CARD_TYPE_ICONS.suspect} ${accusation.suspect}`,
    `${CARD_TYPE_ICONS.weapon} ${accusation.weapon}`,
    `${CARD_TYPE_ICONS.place} ${accusation.place}`
  ].join(' | ');
}

/** "🕵️ Sospechoso" */
export function formatCardTypeLabel(card: Card): string {
  return `${CARD_TYPE_ICONS[card.type]} ${CARD_TYPE_LABELS_ES[card.type]}`;
}

/** Nombre del jugador con los sufijos habituales. */
export function formatPlayerLabel(player: Pick<Player, 'name'>, isMe: boolean): string {
  return isMe ? `${player.name} (Tu)` : player.name;
}

export function formatChatSender(message: LobbyChatMessage, isMe: boolean): string {
  return isMe ? `${message.senderName} (Tu)` : message.senderName;
}

/** Codigo de mesa en mayusculas, para mostrar. */
export function formatRoomCode(roomId: string): string {
  return roomId.toUpperCase();
}

/** Recorta un texto largo agregando puntos suspensivos. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1))}…`;
}

/** Primera linea de un log, util para vistas compactas (mobile). */
export function formatActionLogSummary(log: ActionLog, maxLength = 60): string {
  const firstLine = log.text.split('\n').find(line => line.trim()) ?? '';
  return truncate(firstLine.trim(), maxLength);
}
