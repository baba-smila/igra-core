import '@igrajs/core/extensions/index.js';
import { matchFromArray, MatchType } from '../regex.js';

declare global {
  interface Array<T> {
    distinct(): T[];
    toObject<K extends string | number | symbol = string, V = T>(
      keySelector?: (item: T, index?: number) => K,
      valueSelector?: (item: T, index?: number) => V,
    ): Record<K, V>;
    shuffle(): T[];
    average(): T extends number ? never : number;
    contrast(intensity?: number): T extends number ? never : number[];
    someMatch(
      pattern: string,
      type?: MatchType,
    ): T extends string ? boolean : never;
    filterMatch(
      pattern: string,
      type?: MatchType,
    ): T extends string ? string[] : never;
    findMatch(
      pattern: string,
      type?: MatchType,
    ): T extends string ? string | undefined : never;
  }
}

Array.prototype.someMatch = function (
  this: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return this.some(matchFromArray(pattern, type));
};

Array.prototype.filterMatch = function (
  this: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return this.filter(matchFromArray(pattern, type));
};

Array.prototype.findMatch = function (
  this: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return this.find(matchFromArray(pattern, type));
};

Array.prototype.average = function (this: number[]) {
  if (this.length === 0) return 0;
  return this.reduce((a, b) => a + b) / this.length;
};

Array.prototype.contrast = function (
  this: number[],
  intensity = 0.5,
): number[] {
  const average = this.average();

  return this.map((val) => {
    if (val < average) {
      return val * intensity; // Lower the value further
    } else {
      return val * (1 + intensity); // Increase the value further
    }
  });
};

Array.prototype.shuffle = function (this: any[]) {
  const newArray = [...this];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

Array.prototype.distinct = function <T>(this: T[]) {
  return [...new Set(this)];
};

Array.prototype.toObject = function (
  this: any[],
  keySelector = null,
  valueSelector = null,
) {
  return Object.fromEntries(
    this.map((v, i) => [
      keySelector ? keySelector(v, i) : v,
      valueSelector ? valueSelector(v, i) : v,
    ]),
  );
};
