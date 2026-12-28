import type { Room, Card } from './types.js';

export const rooms: Record<string, Room> = {};

/** Cartas de la mezcla original (temática de viajes), para el modo cartas. */
export const defaultDeck: Card[] = [
  { name: 'El Mochilero', type: 'suspect' }, { name: 'La Azafata', type: 'suspect' },
  { name: 'El Guía Turístico', type: 'suspect' }, { name: 'El Piloto', type: 'suspect' },
  { name: 'El Recepcionista', type: 'suspect' }, { name: 'El Influencer', type: 'suspect' },

  { name: 'Palo de Selfie', type: 'weapon' }, { name: 'Pasaporte Falso', type: 'weapon' },
  { name: 'Café Envenenado', type: 'weapon' }, { name: 'Candado de Valija', type: 'weapon' },
  { name: 'Souvenir Pesado', type: 'weapon' }, { name: 'Almohada de Cuello', type: 'weapon' },

  { name: 'Aeropuerto', type: 'place' }, { name: 'Habitación de Hotel', type: 'place' },
  { name: 'Ruinas Antiguas', type: 'place' }, { name: 'Playa', type: 'place' },
  { name: 'Mercado Callejero', type: 'place' }, { name: 'Museo', type: 'place' },
  { name: 'Tren Nocturno', type: 'place' }, { name: 'Restaurante', type: 'place' },
  { name: 'Aduana', type: 'place' },
];
/**
 * Cartas del Cluedo (manual F6420, pág. 2): 6 personajes, 6 armas y 9 habitaciones.
 * Son las que usa el modo tablero; las habitaciones coinciden con las salas del mapa.
 */
export const cluedoDeck: Card[] = [
  { name: 'Srta. Escarlata', type: 'suspect' }, { name: 'Coronel Rubio', type: 'suspect' },
  { name: 'Alcalde Pino', type: 'suspect' }, { name: 'Abogada Mar', type: 'suspect' },
  { name: 'Profesor Mora', type: 'suspect' }, { name: 'Chef Blanca', type: 'suspect' },

  { name: 'Candelabro', type: 'weapon' }, { name: 'Herramienta', type: 'weapon' },
  { name: 'Tubería de plomo', type: 'weapon' }, { name: 'Pistola', type: 'weapon' },
  { name: 'Puñal', type: 'weapon' }, { name: 'Cuerda', type: 'weapon' },

  { name: 'Salón', type: 'place' }, { name: 'Cocina', type: 'place' },
  { name: 'Sala de billar', type: 'place' }, { name: 'Invernadero', type: 'place' },
  { name: 'Comedor', type: 'place' }, { name: 'Vestíbulo', type: 'place' },
  { name: 'Biblioteca', type: 'place' }, { name: 'Despacho', type: 'place' },
  { name: 'Sala de baile', type: 'place' },
];
