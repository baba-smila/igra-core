import _ from 'lodash';
import { HasIndex } from './types/HasIndex.js';

export function average(arr: number[]) {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b) / arr.length;
}

export function contrast(arr: number[], intensity = 0.5): number[] {
  const avg = average(arr);

  return arr.map((val) => {
    if (val < avg) {
      return val * intensity; // Lower the value further
    } else {
      return val * (1 + intensity); // Increase the value further
    }
  });
}

export function shuffle(arr: any[]) {
  const newArray = [...arr];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export function distinct<T>(arr: T[]) {
  return [...new Set(arr)];
}

export function toObject<T, U = T>(
  arr: T[],
  keySelector?: (item: T, index: number) => string,
  valueSelector?: (item: T, index: number) => U,
): Record<string, U> {
  return Object.fromEntries(
    arr.map((v, i) => [
      keySelector ? keySelector(v, i) : v,
      valueSelector ? valueSelector(v, i) : v,
    ]),
  );
}

export function zipArrays<T>(array1: T[], array2: T[], clear = true): T[] {
  const zipped = Array.from({ length: Math.max(array1.length, array2.length) }, (_, index) => [
    array1[index],
    array2[index],
  ]).flat() as T[];

  if (clear) return zipped.filter((v) => v !== undefined);

  return zipped;
}

export function alternateArrays<T>(array1: T[], array2: T[]): T[] {
  if (array1.length !== array2.length) throw new Error('Arrays must be of equal length');

  return array1.map((_, i) => (i % 2 == 0 ? array1 : array2)[i]);
}

export function multipleForEach<T1, T2, T3>(
  array1: T1[],
  array2: T2[],
  array3: T3[],
  callback: (values: [T1, T2, T3], index: number) => void,
): void;
export function multipleForEach<T1, T2>(
  array1: T1[],
  array2: T2[],
  callback: (values: [T1, T2], index: number) => void,
): void;
export function multipleForEach<T>(
  arrays: T[][],
  callback: (values: T[], index: number) => void,
): void;
export function multipleForEach(...args: any[]): void {
  const callback = args.pop();
  const arrays = args;
  const max = Math.max(...arrays.map((a) => a.length));

  for (let index = 0; index < max; index++) {
    callback(
      _.map(arrays, (array) => array[index % array.length]),
      index,
    );
  }
}

export function indexArrayToArray(
  fromArr: HasIndex[],
  toArr: any[],
  reverse = false,
  useIndexProperty = false,
) {
  let result: Record<number, number[]> = {};

  if (fromArr.length < toArr.length) {
    toArr.forEach((_, to) => {
      let from = Math.round(
        !reverse
          ? to.map(0, toArr.length - 1, 0, fromArr.length - 1)
          : to.map(0, toArr.length - 1, fromArr.length - 1, 0),
      );

      if (useIndexProperty) from = fromArr[from].index;

      if (!result[from]) result[from] = [];
      result[from].push(to);
    });
  } else {
    fromArr.forEach((_, from) => {
      const to = Math.round(
        !reverse
          ? from.map(0, fromArr.length - 1, 0, toArr.length - 1)
          : from.map(fromArr.length - 1, 0, 0, toArr.length - 1),
      );

      if (useIndexProperty) from = fromArr[from].index;

      result[from] = [to];
    });
  }

  return result;
}
