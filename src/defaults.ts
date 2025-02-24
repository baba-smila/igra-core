import _ from 'lodash';
import { mergeToOriginWithArrays } from './merge.js';

// interface G<T extends any> {}

export function defaults<T extends object>(target: T, ...sources: T[]): T {
  return mergeToOriginWithArrays(target, ...sources, _.cloneDeep(target));
}

export function d<
  Type extends object,
  TDefault extends object,
  TValues extends Type,
>(
  typeDefault: TDefault,
  values?: Partial<TValues>,
  exclude?: (keyof TDefault)[],
): Type;
export function d<Type extends object, TDefault extends object>(
  typeDefault: TDefault,
  exclude?: (keyof TDefault)[],
): Type;
export function d(typeDefault: any, ...rest: any[]): any {
  let values: any;
  let exclude: string[];
  if (rest.length == 1) {
    if (Array.isArray(rest[0])) exclude = rest[0];
    else values = rest[0];
  } else {
    values = rest[0];
    exclude = rest[1];
  }

  const clone = _.cloneDeep(typeDefault);

  if (exclude) exclude.forEach((key) => delete clone[key]);

  if (!values) return clone;

  return _.merge(clone, values) as any;
}
