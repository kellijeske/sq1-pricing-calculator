/**
 * Domain types – the "what" of the system.
 * All product/option/material/pricing concepts live here.
 * UI and data layers import from this file only.
 */

export type OptionType = 'select' | 'material';

/** A single choice the user can pick (e.g. "8.5 x 11", "100# Gloss") */
export interface OptionValue {
  id: string;
  label: string;
  /** Add this amount to the price (can be negative). Used for size/material upsells. */
  priceModifier: number;
}

/** Definition of one option on a product (e.g. "Size", "Material") */
export interface OptionDef {
  key: string;
  label: string;
  type: OptionType;
  /** For type 'select': list of choices. For type 'material': ids from materials library. */
  values: OptionValue[];
}

/** Material from the shared library – referenced by product options */
export interface Material {
  id: string;
  name: string;
  /** Added to price when this material is selected */
  priceModifier: number;
}

/** A sellable product with a base price and which options it has */
export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  /** Keys of options that apply to this product (e.g. ["size", "material", "quantity"]) */
  optionKeys: string[];
}

/** User's current choices – key is option key, value is the chosen value id */
export type Selections = Record<string, string>;

/** Result of pricing: final number + optional breakdown for learning */
export interface PriceResult {
  total: number;
  breakdown: { label: string; amount: number }[];
  /** How many product sizes fit on the parent sheet (for formula preview). */
  fits?: number;
}

/** Size inputs (width × length) for the configurator */
export interface SizeInput {
  width: number;
  length: number;
}

/** Option that multiplies the running price (e.g. 1.5 for double-sided). Applied first. */
export interface ConfiguratorOptionMultiplier {
  id: string;
  name: string;
  type: 'multiplier';
  /** Multiply price by this (e.g. 1.5). */
  multiplier: number;
  selected: boolean;
}

/** Option that adds Base + (IncrementPrice × floor(qty / IncrementQty)). Applied after multipliers. */
export interface ConfiguratorOptionAddition {
  id: string;
  name: string;
  type: 'addition';
  base: number;
  price: number;
  incrementQty: number;
  selected: boolean;
}

export type ConfiguratorOption = ConfiguratorOptionMultiplier | ConfiguratorOptionAddition;
