import type { Room, Card } from './types.js';

export const rooms: Record<string, Room> = {};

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