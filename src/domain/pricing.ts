/**
 * Pricing – Material cost is spread by how many product sizes fit on the parent sheet.
 * No base price. Per-unit material cost = material price ÷ fits per sheet.
 * UI never does price math; it calls computeConfiguratorPrice(...).
 */

import type { PriceResult, SizeInput, ConfiguratorOption } from './types';

/** Format a number as USD currency (e.g. $25.00) */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** How many product sizes fit on the parent sheet (no rotation). */
function fitsOnParentSheet(parent: SizeInput, size: SizeInput): number {
  if (size.width <= 0 || size.length <= 0) return 1;
  const perWidth = parent.width > 0 ? Math.floor(parent.width / size.width) : 0;
  const perLength = parent.length > 0 ? Math.floor(parent.length / size.length) : 0;
  const fits = perWidth * perLength;
  return fits > 0 ? fits : 1;
}

export function computeConfiguratorPrice(
  materialPrice: number,
  parentSheet: SizeInput,
  size: SizeInput,
  options: ConfiguratorOption[],
  quantity: number
): PriceResult {
  const breakdown: PriceResult['breakdown'] = [];
  const materialTotal = Number(materialPrice) || 0;
  const fits = fitsOnParentSheet(parentSheet, size);
  const materialPerUnit = Math.round((materialTotal / fits) * 100) / 100;

  if (parentSheet.width > 0 || parentSheet.length > 0) {
    breakdown.push({
      label: `Parent sheet: ${parentSheet.width} × ${parentSheet.length}`,
      amount: 0,
    });
  }
  if (size.width > 0 || size.length > 0) {
    breakdown.push({
      label: `Size: ${size.width} × ${size.length}`,
      amount: 0,
    });
  }
  breakdown.push({
    label: `Material (${fits} per sheet)`,
    amount: materialPerUnit,
  });

  const qty = quantity > 0 ? quantity : 1;
  let runningTotal = Math.round(materialPerUnit * qty * 100) / 100;

  // 1. Multiplier options first (multiply the price)
  for (const opt of options) {
    if (opt.type !== 'multiplier' || !opt.selected) continue;
    const mult = Math.max(0, Number(opt.multiplier) || 1);
    runningTotal = Math.round(runningTotal * mult * 100) / 100;
    breakdown.push({
      label: `${opt.name.trim() || 'Option'} (×${mult})`,
      amount: 0,
    });
  }

  // 2. Addition options next (add base + price × floor(qty / incQty))
  let additionTotal = 0;
  for (const opt of options) {
    if (opt.type !== 'addition' || !opt.selected) continue;
    const base = Math.round((Number(opt.base) || 0) * 100) / 100;
    const price = Math.round((Number(opt.price) || 0) * 100) / 100;
    const incQty = Math.max(1, Math.floor(Number(opt.incrementQty) || 1));
    const optionCost = Math.round((base + price * Math.floor(qty / incQty)) * 100) / 100;
    additionTotal += optionCost;
    breakdown.push({
      label: opt.name.trim() || 'Option',
      amount: optionCost,
    });
  }

  breakdown.push({ label: `Quantity: ${qty}`, amount: 0 });

  const total = Math.round((runningTotal + additionTotal) * 100) / 100;
  return { total, breakdown, fits };
}
