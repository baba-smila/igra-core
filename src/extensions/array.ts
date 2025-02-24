import { IHasIndex } from '@core/types/interfaces/index.js';
import _ from 'lodash';

// TODO: Convert Array functions to extensions
declare global {
  interface Array<T> {
    distinct(): T[];
    toObject<K extends string | number | symbol = string, V = any>(
      keySelector?: (item: T, index?: number) => K,
      valueSelector?: (item: T, index?: number) => V,
    ): Record<K, T>;
  }
}

export const average = (array: number[] | Uint8Array) =>
  (array as number[]).reduce((a, b) => a + b) / array.length;

export function zipArrays<T>(array1: T[], array2: T[], clear = true): T[] {
  const zipped = [].concat.apply([], _.zip(array1, array2));

  if (clear) return zipped.filter((v) => v);

  return zipped;
}

export function alternateArrays<T>(array1: T[], array2: T[]): T[] {
  if (array1.length !== array2.length)
    throw new Error('Arrays must be of equal length');

  return array1.map((_, i) => (i % 2 == 0 ? array1 : array2)[i]);
}

export function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];

  for (let i = array.length - 1; i >= 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = newArray[i];
    newArray[i] = newArray[j];
    newArray[j] = temp;
  }

  return newArray;
}

export function contrastArray(array: number[], intensity = 0.5): number[] {
  const average = array.reduce((sum, val) => sum + val, 0) / array.length;

  return array.map((val) => {
    if (val < average) {
      return val * intensity; // Lower the value further
    } else {
      return val * (1 + intensity); // Increase the value further
    }
  });
}

export function multipleForEach<T1, T2, T3>(
  array1: T1[],
  array2: T2[],
  array3: T3[],
  callback: (values: [T1, T2, T3], index: number) => void,
);
export function multipleForEach<T1, T2>(
  array1: T1[],
  array2: T2[],
  callback: (values: [T1, T2], index: number) => void,
);
export function multipleForEach<T>(
  arrays: T[][],
  callback: (values: T[], index: number) => void,
);
export function multipleForEach(...args: any[]) {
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
  fromArr: IHasIndex[],
  toArr: any[],
  reverse = false,
  useIndexProperty = false,
) {
  let result: Record<number, number[]> = {};

  if (fromArr.length < toArr.length) {
    toArr.forEach((_, to) => {
      let from = Math.round(
        !reverse
          ? mapRange(to, 0, toArr.length - 1, 0, fromArr.length - 1)
          : mapRange(to, 0, toArr.length - 1, fromArr.length - 1, 0),
      );

      if (useIndexProperty) from = fromArr[from].index;

      if (!result[from]) result[from] = [];
      result[from].push(to);
    });
  } else {
    fromArr.forEach((_, from) => {
      const to = Math.round(
        !reverse
          ? mapRange(from, 0, fromArr.length - 1, 0, toArr.length - 1)
          : mapRange(from, fromArr.length - 1, 0, 0, toArr.length - 1),
      );

      if (useIndexProperty) from = fromArr[from].index;

      result[from] = [to];
    });
  }

  return result;
}

function mapRange(
  number: number,
  fromStart: number,
  fromEnd: number,
  toStart: number,
  toEnd: number,
) {
  return (
    toStart + ((number - fromStart) / (fromEnd - fromStart)) * (toEnd - toStart)
  );
}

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
