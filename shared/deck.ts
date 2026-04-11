import type { CardType } from './types';

export interface Card {
  name: string;
  type: CardType;
}

export const deck: Card[] = [
  // Sospechosos (6)
  { name: 'El Mochilero', type: 'suspect' }, { name: 'La Azafata', type: 'suspect' },
  { name: 'El Guía Turístico', type: 'suspect' }, { name: 'El Piloto', type: 'suspect' },
  { name: 'El Recepcionista', type: 'suspect' }, { name: 'El Influencer', type: 'suspect' },

  // Armas (6)
  { name: 'Palo de Selfie', type: 'weapon' }, { name: 'Pasaporte Falso', type: 'weapon' },
  { name: 'Café Envenenado', type: 'weapon' }, { name: 'Candado de Valija', type: 'weapon' },
  { name: 'Souvenir Pesado', type: 'weapon' }, { name: 'Almohada de Cuello', type: 'weapon' },

  // Lugares (9)
  { name: 'Aeropuerto', type: 'place' }, { name: 'Habitación de Hotel', type: 'place' },
  { name: 'Ruinas Antiguas', type: 'place' }, { name: 'Playa', type: 'place' },
  { name: 'Mercado Callejero', type: 'place' }, { name: 'Museo', type: 'place' },
  { name: 'Tren Nocturno', type: 'place' }, { name: 'Restaurante', type: 'place' },
  { name: 'Aduana', type: 'place' },
];