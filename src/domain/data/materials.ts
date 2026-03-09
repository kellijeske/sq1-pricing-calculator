/**
 * Materials library – shared across products that have a "material" option.
 * In a real app this might come from a DB; here it's just an array.
 */

import type { Material } from '../types';

export const materials: Material[] = [
  { id: 'mat-60', name: '60# Uncoated Text', priceModifier: -2 },
  { id: 'mat-80', name: '80# Gloss Text', priceModifier: 0 },
  { id: 'mat-100', name: '100# Gloss Cover', priceModifier: 5 },
  { id: 'mat-14pt', name: '14pt Cardstock', priceModifier: 8 },
];
