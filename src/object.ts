import _ from 'lodash';
import '@igrajs/core/extensions/index.js';
import { distinct, shuffle } from './array.js';

/**
 * This code is licensed under the terms of the MIT license
 *
 * Deep diff between two object, using lodash
 * @param  {Object} a Object compared
 * @param  {Object} b   Object to compare with
 * @return {Object}        Return a new object who represent the diff
 */
export function diffObjects(a, b) {
  function changes(a, b) {
    return _.transform(a, function (result, value, key) {
      if (!_.isEqual(value, b[key])) {
        result[key] = _.isObject(value) && _.isObject(b[key]) ? changes(value, b[key]) : value;
      }
    });
  }
  return changes(a, b);
}

export function sortObjectABC(obj: object) {
  // Recursively sort object keys by alphabetical order - numbers last
  const sorted: any = {};

  Object.keys(obj)
    .sort((a, b) => {
      if (isNaN(+a) && isNaN(+b)) return a.localeCompare(b);
      else if (isNaN(+a)) return -1;
      else if (isNaN(+b)) return 1;
      else return +a - +b;
    })
    .forEach((key) => {
      if (obj[key] && typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
        sorted[key] = sortObjectABC(obj[key]);
      } else {
        sorted[key] = obj[key];
      }
    });

  return sorted;
}

export function mapObject<T extends object, TKey extends string | number, TValue extends any>(
  obj: T,
  fn: (key: string | number, value: any) => [TKey, TValue],
): Record<TKey, TValue> {
  return Object.fromEntries(
    Object.entries(obj)
      .map(([key, value]) => fn(key, value))
      .filter((v) => !!v),
  ) as Record<TKey, TValue>;
}

// export function filterObject<
//   T extends object,
//   TKey extends string | number,
//   TValue extends any,
// >(
//   obj: T,
//   fn: (key: string | number, value: any) => boolean,
// ): Record<TKey, TValue> {
//   return Object.fromEntries(
//     Object.entries(obj).filter(([key, value]) => fn(key, value)),
//   ) as T;
// }

export function resolveFunctionObj(obj: any) {
  const resolved: any = {};

  for (let key in obj) {
    const val = obj[key];
    if (typeof val == 'object') resolved[key] = resolveFunctionObj(val);
    else if (typeof val == 'function') {
      try {
        resolved[key] = val();
      } catch (e) {
        resolved[key] = e;
      }
    } else resolved[key] = val;
  }

  return resolved;
}

export function filterObject<T extends object>(
  obj: T,
  predicate: (path: string, value: any) => boolean,
  recursive = false,
  nullIfEmpty = true,
): Partial<T> {
  function filterInternal(objInternal: any, parentPath = ''): any {
    const result: any = {};

    for (const key in objInternal) {
      const value = objInternal[key];
      const path = `${parentPath}${key}`;

      if (!predicate(path, value)) continue;

      if (typeof value === 'object' && value !== null && recursive) {
        result[key] = filterInternal(value, `${path}.`);
      } else {
        result[key] = value;
      }
    }

    // If the result is empty and nullIfEmpty is true, return null
    if (nullIfEmpty && Object.keys(result).length === 0) return null;

    return result;
  }

  return filterInternal(obj);
}

export function emptyObject(obj: object): void {
  Object.keys(obj).forEach((key) => delete obj[key]);
}

export function shuffleObject<T extends object>(obj: T): T {
  const newObj: T = {} as T;
  const keys = Object.keys(obj);
  const shuffled = shuffle(keys);

  keys.forEach((_, i) => (newObj[shuffled[i]] = obj[keys[i]]));

  return newObj;
}

export function contrastObject(
  obj: { [key: string | number]: number },
  times = 1,
): { [key: string]: number } {
  let result = { ...obj };

  while (times--) {
    result = Object.fromEntries(
      Object.entries(result).map(([key, value]) => {
        if (value < 0.5) {
          return [key, value * value]; // Decrease further
        } else {
          return [key, 1 - (1 - value) * (1 - value)]; // Amplify
        }
      }),
    );
  }

  return result;
}

export function objectFromKeys(obj: object): { [key: string]: string } {
  return Object.fromEntries(Object.entries(obj).map(([key]) => [key, key]));
}

export function filterObjects<T extends object>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => typeof value !== 'object'),
  ) as T;
}

// Recursively pulls every string out of a string, string[], or nested object of the above
export function extractStrings(value: unknown): string[] {
  const results: string[] = [];

  const walk = (v: unknown) => {
    if (typeof v === 'string') results.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };

  walk(value);
  return distinct(results);
}
