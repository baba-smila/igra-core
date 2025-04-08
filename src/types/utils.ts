import { Ctor } from './Ctor.js';

export type NumbersOnly<T extends object> = Only<T, number>;

export type PrimitivesOnly<T extends object> = Only<
  T,
  number | string | boolean | bigint
>;

export type Only<T extends object, TValue extends any> = Exclude<
  Extract<T, TValue | object>,
  Function
>;

export type ReplaceNumbers<T extends object, TWith> = {
  [key in keyof T]: T[key] extends object
    ? T[key] extends Function
      ? T[key]
      : T[key] extends Array<any>
        ? T[key]
        : ReplaceNumbers<T[key], TWith>
    : T[key] extends number
      ? TWith
      : T[key];
};
export type ReplaceStrings<T extends object, TWith> = {
  [key in keyof T]: T[key] extends object
    ? T[key] extends Function
      ? T[key]
      : T[key] extends Array<any>
        ? T[key]
        : ReplaceStrings<T[key], TWith>
    : T[key] extends string
      ? TWith
      : T[key];
};

export type ReplaceValues<T extends object, TWith> = {
  [key in keyof T]: T[key] extends object
    ? ReplaceValues<T[key], TWith>
    : TWith;
};

export type ReplaceValuesWithArrays<T extends object = any, TValue = any> = {
  [key in keyof T]: T[key] extends object
    ? T[key] extends Function
      ? T[key]
      : T[key] extends Array<any>
        ? ArrayType<T[key]> extends object
          ? ReplaceValuesWithArrays<ArrayType<T[key]>, TValue>
          : TValue
        : ReplaceValuesWithArrays<T[key], TValue>
    : T[key] extends number
      ? TValue
      : T[key];
};

export type ArrayType<T> = T extends (infer U)[] ? U : T;

type Prev = [
  never,
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  ...0[],
];

type Join<K, P> = K extends string | number
  ? P extends string | number
    ? `${K}${'' extends P ? '' : '.'}${P}`
    : never
  : never;

export type Leaf<T, D extends number = 2> = [D] extends [never]
  ? never
  : T extends object
    ? { [K in keyof T]-?: Join<K, Leaf<T[K], Prev[D]>> }[keyof T]
    : '';

export type Path<T, D extends number = 2> = [D] extends [never]
  ? never
  : T extends object
    ? {
        [K in keyof T]-?: K extends string | number
          ? `${K}` | Join<K, Path<T[K], Prev[D]>>
          : never;
      }[keyof T]
    : '';

// TODO: Create a path type that allows for patterns
export type AnyPath<T, D extends number = 2> = Path<T, D> | string;

export type PathType<
  T,
  P extends Path<T>,
> = P extends `${infer K}.${infer Rest}`
  ? T[(K extends `${infer R extends number}` ? R : K) & keyof T] extends infer S
    ? S extends never // make S distributive to work with union object
      ? never
      : Rest extends Path<S>
        ? PathType<S, Rest>
        : never // impossible route
    : never // impossible route
  : T[(P extends `${infer R extends number}` ? R : P) & keyof T];
