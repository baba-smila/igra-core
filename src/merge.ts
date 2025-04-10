import { multipleForEach } from '@core/extensions/index.js';
import _ from 'lodash';

export function mergeToOrigin<T extends object>(origin: T, ...objects: T[]): T {
  return _.merge(origin, ...fillMissing<T>(objects));
}

export function merge<T extends object>(...objects: T[]): T {
  return _.merge({}, ...fillMissing<T>(objects));
}

function fillMissing<T extends object>(objects: T[]) {
  return objects.map((obj) => obj || {});
}

export function mergeToOriginWithArrays<T extends object>(
  origin: T,
  ...objects: T[]
): T {
  return _mergeWithArrays(true, origin, ...objects);
}

export function mergeWithArrays<T extends object>(...objects: T[]): T {
  return _mergeWithArrays(false, ...objects);
}

export function _mergeWithArrays<T extends object>(
  toOrigin: boolean,
  ...objects: T[]
): T {
  const target = toOrigin ? objects[0] : ({} as T);
  const sources = fillMissing(toOrigin ? objects.slice(1) : objects);

  return _.mergeWith(target, ...sources, (firstVal: any, secondVal: any) => {
    if (Array.isArray(firstVal) && Array.isArray(secondVal))
      return mergeArrays(toOrigin, firstVal, secondVal);
    else if (
      // Check if both values are objects and not null
      typeof firstVal == 'object' &&
      !!firstVal &&
      typeof secondVal == 'object' &&
      !!secondVal
    )
      // Recurse through objects
      return _mergeWithArrays(toOrigin, firstVal, secondVal);
    else return secondVal;
  });
}

function mergeArrays(toOrigin: boolean, firstArr: any[], secondArr: any[]) {
  const result = [];

  // If both arrays are of primitives - concat them
  // if (typeof firstArr[0] != 'object' && typeof secondArr[0] != 'object')
  //   return firstArr.concat(secondArr);

  multipleForEach(firstArr, secondArr, ([firstItem, secondItem]) => {
    if (Array.isArray(firstItem) && Array.isArray(secondItem))
      // If both items are arrays
      // Recurse through sub arrays
      result.push(mergeArrays(toOrigin, firstItem, secondItem));
    else if (typeof firstItem == 'object' && typeof secondItem == 'object')
      // If both items are objects - merge them
      result.push(_mergeWithArrays(toOrigin, firstItem, secondItem));
    else
      // If both items are not objects - take the second item
      result.push(toOrigin ? firstItem : secondItem);
  });

  return result;
}
