import { convertDistance, getDimensionsFromPreset } from '../../csketch/distances.js';
import type { UnitType } from '../../csketch/types.js';

export const pageSizes = [
  'a0',
  'a1',
  'a2',
  'a3',
  'a4',
  'a5',
  'a6',
  'letter',
  'legal',
  'tabloid',
] as const;
export const pageUnits = ['px', 'mm', 'cm', 'in', 'pt', 'pc'] as const;

export function convertPageSize(
  dimensions: Record<string, unknown>,
  units: UnitType,
): Record<string, unknown> {
  const from = (dimensions.units || 'px') as UnitType;
  const ppi = Number(dimensions.pixelsPerInch ?? 72);
  if (!Number.isFinite(ppi) || ppi <= 0) throw new Error('Resolution must be greater than zero');
  const converted = { ...dimensions, units };
  for (const key of ['width', 'height', 'bleed']) {
    const value = dimensions[key];
    if (typeof value === 'number') converted[key] = convertDistance(value, from, units, ppi);
  }
  return converted;
}

export function applyPageSize(
  dimensions: Record<string, unknown>,
  size: string,
): Record<string, unknown> {
  const units = (dimensions.units || 'px') as UnitType;
  const ppi = Number(dimensions.pixelsPerInch ?? 72);
  if (!Number.isFinite(ppi) || ppi <= 0) throw new Error('Resolution must be greater than zero');
  const [short, long] = getDimensionsFromPreset(size, units, ppi);
  const landscape = dimensions.orientation === 'landscape';
  return { ...dimensions, width: landscape ? long : short, height: landscape ? short : long };
}

export function matchingPageSize(dimensions: Record<string, unknown>): string {
  if (!(Number(dimensions.width) > 0) || !(Number(dimensions.height) > 0)) return '';
  return (
    pageSizes.find((size) => {
      const preset = applyPageSize(dimensions, size);
      return (
        Math.abs(Number(preset.width) - Number(dimensions.width)) < 0.01 &&
        Math.abs(Number(preset.height) - Number(dimensions.height)) < 0.01
      );
    }) ?? ''
  );
}
