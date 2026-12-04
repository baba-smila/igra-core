import { mapRange as _mapRange } from '@tweakpane/core';
import { clamp as _clamp } from './misc.js';

export function mapRange(
  value: number,
  fromStart: number,
  fromEnd: number,
  toStart: number,
  toEnd: number,
  clamp = true,
): number {
  const newValue = ((value - fromStart) / (fromEnd - fromStart)) * (toEnd - toStart) + toStart;

  // Support descending output ranges (toStart > toEnd) by ordering the bounds
  return clamp
    ? _clamp(newValue, Math.min(toStart, toEnd), Math.max(toStart, toEnd))
    : newValue;
}
