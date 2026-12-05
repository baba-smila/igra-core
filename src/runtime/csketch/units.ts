import { UnitSystem, UnitType, unitTypes } from './types.js';

export const defaultUnit = 'mm';

export const unitConversions: Record<
  Exclude<UnitType, 'px'>,
  { system: UnitSystem; factor: number }
> = {
  // metric
  m: {
    system: 'metric',
    factor: 1,
  },
  cm: {
    system: 'metric',
    factor: 1 / 100,
  },
  mm: {
    system: 'metric',
    factor: 1 / 1000,
  },
  // imperial
  pt: {
    system: 'imperial',
    factor: 1 / 72,
  },
  pc: {
    system: 'imperial',
    factor: 1 / 6,
  },
  in: {
    system: 'imperial',
    factor: 1,
  },
  ft: {
    system: 'imperial',
    factor: 12,
  },
};

export const unitAnchors: Record<UnitSystem, { unit: Exclude<UnitType, 'px'>; ratio: number }> = {
  metric: {
    unit: 'm',
    ratio: 1 / 0.0254,
  },
  imperial: {
    unit: 'in',
    ratio: 0.0254,
  },
};

export function parseUnit(unit: string): UnitType {
  const normalized = unit.toLowerCase();
  if (unitTypes.includes(normalized as UnitType)) return normalized as UnitType;
  throw new Error('Invalid unit "' + unit + '", must be one of: ' + unitTypes.join(', '));
}
