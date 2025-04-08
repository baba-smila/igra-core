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
    mapRange(
      fromStart: number,
      fromEnd: number,
      toStart: number,
      toEnd: number,
    ): number;
  }
}

export function clamp(input: number, min: number, max: number): number {
  return input < min ? min : input > max ? max : input;
}

Number.prototype.mapRange = function map(
  this: number,
  fromStart: number,
  toStart: number,
  fromEnd: number,
  toEnd: number,
): number {
  const mapped: number =
    ((this - fromStart) * (toEnd - fromEnd)) / (toStart - fromStart) + fromEnd;
  return clamp(mapped, fromEnd, toEnd);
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

  if (this.isFloat()) {
    const length = this.toString().split('.')[1].length - 1;
    return parseFloat(`0.${'0'.repeat(Math.min(3, length))}1`);
  } else {
    const length = this.toString().length - 1;
    const base = parseInt(`1${'0'.repeat(Math.min(3, length))}`);

    if (this % base > 0) return (this % base).stepValue();

    return base;
  }
};

Number.prototype.maxValue = function (this: number): number {
  if (this === 0) return 100;

  return (this / this) * 100;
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
