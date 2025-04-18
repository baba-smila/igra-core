import { lerp, LerpEasing } from '@igrajs/core/math/lerp.js';
import { clamp } from '@igrajs/core/math/misc.js';
import { mapRange } from '@igrajs/core/math/range.js';

declare global {
  interface Number {
    in(...values: number[]): boolean;
    isFloat(): boolean;
    isRound(): boolean;
    isEven(): boolean;
    isOdd(): boolean;
    twoDecimals(): number;
    threeDecimals(): number;
    stringify(): string;
    incByStep(jump?: boolean): number;
    decByStep(jump?: boolean): number;
    stepValue(): number;
    maxValue(): number;
    percentageOf(value: number): number;
    fromPercentage(value: number): number;
    decimalRound(places: number): number;
    map(
      fromStart: number,
      fromEnd: number,
      toStart: number,
      toEnd: number,
      clamp?: boolean,
    ): number;
    clamp(min: number, max: number): number;
    lerp(to: number, percent: number, easing?: LerpEasing): number;
  }
}

Number.prototype.lerp = function (
  this: number,
  to: number,
  percent: number,
  easing?: LerpEasing,
) {
  return lerp(this, to, percent, easing);
};

Number.prototype.clamp = function (
  this: number,
  min: number,
  max: number,
): number {
  return clamp(this, min, max);
};

Number.prototype.map = function map(
  this: number,
  fromStart: number,
  fromEnd: number,
  toStart: number,
  toEnd: number,
  clamp = true,
): number {
  return mapRange(this, fromStart, fromEnd, toStart, toEnd, clamp);
};

Number.prototype.decimalRound = function (
  this: number,
  places: number,
): number {
  const base = Math.pow(10, places);
  return Math.round(this * base + Number.EPSILON) / base;
};

Number.prototype.in = function (this: number, ...values: number[]): boolean {
  return values.includes(this);
};

Number.prototype.percentageOf = function (this: number, value: number): number {
  return (this / value) * 100;
};

Number.prototype.fromPercentage = function (
  this: number,
  value: number,
): number {
  return (this / 100) * value;
};

Number.prototype.stepValue = function (this: number): number {
  if (this === 0 || this === 1) return 1;

  if (this.isFloat()) return 0.01;
  else return 1;

  // if (this.isFloat()) {
  //   const length = this.toString().split('.')[1].length - 1;
  //   return parseFloat(`0.${'0'.repeat(Math.min(3, length))}1`);
  // } else {
  //   const length = this.toString().length - 1;
  //   const base = parseInt(`1${'0'.repeat(Math.min(3, length))}`);

  //   if (this % base > 0) return (this % base).stepValue();

  //   return base;
  // }
};

Number.prototype.maxValue = function (this: number): number {
  // check if this is float
  if (this.isFloat()) return 10;
  else return 1000;
};

Number.prototype.incByStep = function (
  this: number,
  jump: boolean = false,
): number {
  const abs = Math.abs(this);
  let step = abs.stepValue();

  if (jump && step > 1 && abs == step) step = step * 10;

  return this + step;
};

Number.prototype.decByStep = function (
  this: number,
  jump: boolean = false,
): number {
  const abs = Math.abs(this);
  let step = abs.stepValue();

  if (jump && step > 1 && abs == step) step = step / 10;

  return this - step;
};

Number.prototype.isFloat = function (this: number): boolean {
  return Number(this) === this && this % 1 !== 0;
};

Number.prototype.isRound = function (this: number): boolean {
  return this % 1 === 0;
};

Number.prototype.isEven = function (this: number): boolean {
  return this % 2 === 0;
};

Number.prototype.isOdd = function (this: number): boolean {
  return this % 2 !== 0;
};

Number.prototype.twoDecimals = function (this: number): number {
  return Math.round(this * 100) / 100;
};

Number.prototype.threeDecimals = function (this: number): number {
  return Math.round(this * 1000) / 1000;
};

Number.prototype.stringify = function (this: number): string {
  if (special[this]) return special[this];
  if (this % 10 === 0) return deca[Math.floor(this / 10) - 2] + 'ieth';
  return deca[Math.floor(this / 10) - 2] + 'y-' + special[this % 10];
};

var special: { [key: number]: string } = {
  0: 'zeroth',
  1: 'first',
  2: 'second',
  3: 'third',
  4: 'fourth',
  5: 'fifth',
  6: 'sixth',
  7: 'seventh',
  8: 'eighth',
  9: 'ninth',
  10: 'tenth',
  11: 'eleventh',
  12: 'twelfth',
  13: 'thirteenth',
  14: 'fourteenth',
  15: 'fifteenth',
  16: 'sixteenth',
  17: 'seventeenth',
  18: 'eighteenth',
  19: 'nineteenth',
  40: 'fortieth',
};
var deca = [
  'twent',
  'thirt',
  'fort',
  'fift',
  'sixt',
  'sevent',
  'eight',
  'ninet',
];

function stringifyNumber(n) {}

export {};
