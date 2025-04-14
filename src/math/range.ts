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
  const newValue =
    ((value - fromStart) / (fromEnd - fromStart)) * (toEnd - toStart) + toStart;

  return clamp ? _clamp(newValue, toStart, toEnd) : newValue;
}
