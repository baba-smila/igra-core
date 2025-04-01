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
      // !firstVal?.__primitive &&
      // !secondVal?.__primitive
    )
      return _mergeWithArrays(toOrigin, firstVal, secondVal);
    else return secondVal;
  });
}

function mergeArrays(toOrigin: boolean, firstArr: any[], secondArr: any[]) {
  const result = [];

  multipleForEach(firstArr, secondArr, ([firstItem, secondItem]) => {
    if (Array.isArray(firstItem) && Array.isArray(secondItem))
      result.push(mergeArrays(toOrigin, firstItem, secondItem));
    else if (
      typeof firstItem == 'object' &&
      typeof secondItem == 'object'
      // !firstItem?.__primitive &&
      // !secondItem?.__primitive
    )
      result.push(_mergeWithArrays(toOrigin, firstItem, secondItem));
    else result.push(toOrigin ? firstItem : secondItem);
  });

  return result;
}
