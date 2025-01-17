import { ReplaceStrings } from '@igrajs/base/types/utils.js';
import { Vector } from '@igrajs/base/class/index.js';

export type EquationString = string; // A simple string that represents an equation (eg. 'a + b')
export type Equation = (params: object, thisArg?: any) => EquationResult;
export type Equations<T extends object = any> = ReplaceStrings<T, Equation>;
export type EquationsResults<T extends object = any> = ReplaceStrings<
  T,
  EquationResult
>;
export const EmptyEquation: Equation = () => null;

// Add transform result
export class EquationResult {
  constructor(public value: number | number[] = null) {}

  get single() {
    return this.value as number;
  }

  get first() {
    return this.array[0] ?? (this.value as number);
  }

  get array() {
    return typeof this.value == 'number' ? [this.value] : this.value;
  }

  get x() {
    return this.first;
  }

  get y() {
    return this.array[1] ?? (this.value as number);
  }

  get z() {
    return this.array[2] ?? (this.value as number);
  }

  get vector() {
    return new Vector(this.x, this.y);
  }
}
