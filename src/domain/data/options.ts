/**
 * Option definitions – what choices exist for size, material, quantity, etc.
 * Products reference these by key (optionKeys). Materials come from materials.ts.
 */

import type { OptionDef } from '../types';
import { materials } from './materials';

/** Shared option definitions. Key = option key used by products. */
export const optionDefs: Record<string, OptionDef> = {
  size: {
    key: 'size',
    label: 'Size',
    type: 'select',
    values: [
      { id: '4x6', label: '4" x 6"', priceModifier: 0 },
      { id: '8.5x11', label: '8.5" x 11"', priceModifier: 3 },
      { id: '11x17', label: '11" x 17"', priceModifier: 8 },
    ],
  },
  material: {
    key: 'material',
    label: 'Material',
    type: 'material',
    values: materials.map((m) => ({
      id: m.id,
      label: m.name,
      priceModifier: m.priceModifier,
    })),
  },
  quantity: {
    key: 'quantity',
    label: 'Quantity',
    type: 'select',
    values: [
      { id: '100', label: '100', priceModifier: 0 },
      { id: '250', label: '250', priceModifier: 5 },
      { id: '500', label: '500', priceModifier: -5 },
      { id: '1000', label: '1,000', priceModifier: -12 },
    ],
  },
};
