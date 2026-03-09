/**
 * Products – each has a base price and which options apply.
 * Options are defined in options.ts; we only store option keys here.
 */

import type { Product } from '../types';

export const products: Product[] = [
  {
    id: 'flyers',
    name: 'Flyers',
    description: 'Simple flyers. Pick size, material, quantity.',
    basePrice: 25,
    optionKeys: ['size', 'material', 'quantity'],
  },
  {
    id: 'business-cards',
    name: 'Business Cards',
    description: 'Standard business cards.',
    basePrice: 35,
    optionKeys: ['material', 'quantity'],
  },
];
