// ─────────────────────────────────────────────────────────────────────────────
// Reglas puras del juego. Sin React, sin DOM, sin socket.io.
//
// Origen: server/game.ts (shuffleDeck, reparto) y server/store.ts (defaultDeck).
//
// IMPORTANTE: el juego es "server-authoritative". Estas funciones estan aca para
// que el server las use como fuente unica y para que el cliente pueda validar o
// previsualizar. El resultado real de una acusacion SIEMPRE lo decide el server
// (ver MIGRATION-AUDIT.md §1): nunca resuelvas una acusacion en el cliente,
// porque implicaria mandarle el sobre y las cartas ajenas.
// ─────────────────────────────────────────────────────────────────────────────

import type { Accusation, Card, CardType, Envelope } from '../types';
import { MIN_CARDS_PER_TYPE, ROOM_CODE_LENGTH } from '../utils/constants';

/** Fuente de azar inyectable: permite tests deterministas. */
export type RandomFn = () => number;

const CARD_TYPES: readonly CardType[] = ['suspect', 'weapon', 'place'] as const;

// ── Mazo por defecto (antes en server/store.ts) ──────────────────────────────

export const defaultDeck: readonly Card[] = [
  { name: 'El Mochilero', type: 'suspect' },
  { name: 'La Azafata', type: 'suspect' },
  { name: 'El Guía Turístico', type: 'suspect' },
  { name: 'El Piloto', type: 'suspect' },
  { name: 'El Recepcionista', type: 'suspect' },
  { name: 'El Influencer', type: 'suspect' },

  { name: 'Palo de Selfie', type: 'weapon' },
  { name: 'Pasaporte Falso', type: 'weapon' },
  { name: 'Café Envenenado', type: 'weapon' },
  { name: 'Candado de Valija', type: 'weapon' },
  { name: 'Souvenir Pesado', type: 'weapon' },
  { name: 'Almohada de Cuello', type: 'weapon' },

  { name: 'Aeropuerto', type: 'place' },
  { name: 'Habitación de Hotel', type: 'place' },
  { name: 'Ruinas Antiguas', type: 'place' },
  { name: 'Playa', type: 'place' },
  { name: 'Mercado Callejero', type: 'place' },
  { name: 'Museo', type: 'place' },
  { name: 'Tren Nocturno', type: 'place' },
  { name: 'Restaurante', type: 'place' },
  { name: 'Aduana', type: 'place' }
] as const;

/** Copia mutable del mazo por defecto (para poder editarlo por mesa). */
export function createDefaultDeck(): Card[] {
  return defaultDeck.map(card => ({ ...card }));
}

/** Cartas que el mazo "Clásico" deja fuera. El resto del catálogo está permitido. */
export const CLASSIC_LOCKED_CARD_NAMES: readonly string[] = ['Aduana'] as const;

/** Mazo "Clásico": el catálogo por defecto menos las cartas bloqueadas. */
export function createClassicDeck(): Card[] {
  return defaultDeck
    .filter(card => !CLASSIC_LOCKED_CARD_NAMES.includes(card.name))
    .map(card => ({ ...card }));
}

// ── Mezcla y filtrado ────────────────────────────────────────────────────────

/** Fisher–Yates. No muta el array recibido. Antes en server/game.ts. */
export function shuffleDeck(cards: readonly Card[], random: RandomFn = Math.random): Card[] {
  const result = cards.map(card => ({ ...card }));
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a && b) {
      result[i] = b;
      result[j] = a;
    }
  }
  return result;
}

export function cardsByType(deck: readonly Card[], type: CardType): Card[] {
  return deck.filter(card => card.type === type);
}

export function groupDeckByType(deck: readonly Card[]): Record<CardType, Card[]> {
  return {
    suspect: cardsByType(deck, 'suspect'),
    weapon: cardsByType(deck, 'weapon'),
    place: cardsByType(deck, 'place')
  };
}

// ── Armado de la partida ─────────────────────────────────────────────────────

/** El mazo alcanza si cada categoria tiene al menos MIN_CARDS_PER_TYPE cartas. */
export function canDealDeck(deck: readonly Card[]): boolean {
  return CARD_TYPES.every(type => cardsByType(deck, type).length >= MIN_CARDS_PER_TYPE);
}

export interface EnvelopeDraw {
  envelope: Envelope;
  /** Cartas que quedan para repartir entre los jugadores. */
  remaining: Card[];
}

/**
 * Elige una carta de cada categoria para el sobre (la solucion del crimen) y
 * devuelve el resto. Puro: no reparte ni emite nada.
 */
export function pickEnvelope(deck: readonly Card[], random: RandomFn = Math.random): EnvelopeDraw | null {
  const suspects = shuffleDeck(cardsByType(deck, 'suspect'), random);
  const weapons = shuffleDeck(cardsByType(deck, 'weapon'), random);
  const places = shuffleDeck(cardsByType(deck, 'place'), random);

  const suspect = suspects.pop();
  const weapon = weapons.pop();
  const place = places.pop();

  if (!suspect || !weapon || !place) return null;

  return {
    envelope: { suspect, weapon, place },
    remaining: shuffleDeck([...suspects, ...weapons, ...places], random)
  };
}

/** Reparte round-robin. Devuelve una mano por jugador, en orden. */
export function dealCards(cards: readonly Card[], playerCount: number): Card[][] {
  if (playerCount <= 0) return [];
  const hands: Card[][] = Array.from({ length: playerCount }, () => []);
  cards.forEach((card, i) => {
    hands[i % playerCount]?.push({ ...card });
  });
  return hands;
}

export interface GameSetup {
  envelope: Envelope;
  /** Mano de cada jugador, en el mismo orden que se paso el playerCount. */
  hands: Card[][];
}

/**
 * Sobre + reparto en un paso. Es la parte pura de `dealAndBroadcastGame`;
 * el server sigue encargandose de emitir por socket.
 */
export function setupGame(
  deck: readonly Card[],
  playerCount: number,
  random: RandomFn = Math.random
): GameSetup | null {
  const draw = pickEnvelope(deck, random);
  if (!draw || playerCount <= 0) return null;
  return { envelope: draw.envelope, hands: dealCards(draw.remaining, playerCount) };
}

// ── Acusaciones ──────────────────────────────────────────────────────────────

/** Las cartas de una mano que desmienten una acusacion (0, 1, 2 o 3). */
export function findMatchingCards(hand: readonly Card[], accusation: Accusation): Card[] {
  return hand.filter(
    card =>
      card.name === accusation.suspect ||
      card.name === accusation.weapon ||
      card.name === accusation.place
  );
}

/** True si el jugador puede desmentir (tiene al menos una carta de la terna). */
export function canDisprove(hand: readonly Card[], accusation: Accusation): boolean {
  return findMatchingCards(hand, accusation).length > 0;
}

/**
 * Orden de consulta: se pregunta a los jugadores en sentido horario arrancando
 * por el siguiente al acusador. Devuelve indices.
 */
export function disproveOrder(accuserIndex: number, playerCount: number): number[] {
  const order: number[] = [];
  for (let i = 1; i < playerCount; i++) {
    order.push((accuserIndex + i) % playerCount);
  }
  return order;
}

/** SOLO PARA EL SERVER: compara la acusacion con el sobre. */
export function isEnvelopeMatch(envelope: Envelope, accusation: Accusation): boolean {
  return (
    envelope.suspect.name === accusation.suspect &&
    envelope.weapon.name === accusation.weapon &&
    envelope.place.name === accusation.place
  );
}

// ── Turnos ───────────────────────────────────────────────────────────────────

export function nextTurnIndex(currentIndex: number, playerCount: number): number {
  if (playerCount <= 0) return 0;
  return (currentIndex + 1) % playerCount;
}

export function turnRemainingMs(turnStartedAt: number, turnDurationMs: number, now: number): number {
  if (!turnStartedAt) return 0;
  return Math.max(0, turnStartedAt + turnDurationMs - now);
}

// ── Codigos de mesa ──────────────────────────────────────────────────────────

/** Codigo alfanumerico en mayusculas, como los que genera el server. */
export function generateRoomCode(random: RandomFn = Math.random): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += alphabet.charAt(Math.floor(random() * alphabet.length));
  }
  return code;
}
