/**
 * @file Gradual.ts
 * @description This file contains the implementation of the `gradual` function, which provides a way to gradually change a value over time using jQuery animations.
 */

import $ from 'jquery';
import _ from 'lodash';
import { merge } from '@igrajs/base/merge.js';
import { NumbersOnly, ReplaceNumbers } from '@igrajs/base/types/utils.js';

const DEFAULT_OPTIONS: GradualOptions = {
  easing: 'swing',
  duration: 5,
};

type GradualOptions = {
  easing?: string;
  duration?: number;
  radical?: number;
  disable?: boolean;
  onStep?: (value: any) => void;
  onEnd?: (value: any) => void;
};

export type Gradual = (value?: number, immediate?: boolean) => number;
export type GradualObj<T extends object = any> = ReplaceNumbers<T, Gradual>;
export type GradualObjOptions<T extends object> = Partial<{
  [key in keyof NumbersOnly<T>]: NumbersOnly<T>[key] extends object
    ? GradualObjOptions<NumbersOnly<T>[key]>
    : GradualOptions;
}>;

export function gradualObj<T extends object>(
  obj: T,
  globalOptions?: GradualOptions,
  specificOptions?: GradualObjOptions<T>,
): GradualObj<T> {
  let result: GradualObj<T> = {} as GradualObj<T>;

  for (let key in obj) {
    let value = obj[key];
    if (typeof value == 'number')
      result[key] = gradual(value, {
        ...(globalOptions ?? {}),
        ...((specificOptions && specificOptions[key]) ?? {}),
      }) as any;
    else if (typeof value == 'object' && !(value instanceof Array)) {
      result[key] = gradualObj(
        value,
        globalOptions,
        specificOptions && (specificOptions[key] as any),
      ) as any;
    } else {
      result[key] = value as any;
    }
  }

  return result;
}

export function getGradualObjValues<T extends object>(
  obj: GradualObj<T>,
): Partial<T> {
  let result: Partial<T> = {};

  for (let key in obj) {
    let value = obj[key];
    if (typeof value === 'object' && !Array.isArray(value)) {
      result[key] = getGradualObjValues(value as GradualObj) as any;
    } else if (typeof value === 'function' && value['gradual']) {
      result[key] = value();
    }
  }

  return result;
}

export function areZeros<T extends object>(obj: GradualObj<T>): boolean {
  const values = getGradualObjValues(obj);

  for (let key in values) {
    let value = values[key];
    if (typeof value === 'object') {
      if (!areZeros(value as GradualObj)) return false;
    } else if (typeof value === 'number' && value !== 0) return false;
  }
  return true;
}

export function gradual(firstValue: number, options?: GradualOptions): Gradual {
  options = merge(DEFAULT_OPTIONS, options);
  let { radical: ifRadical, disable } = options;

  let current = { value: firstValue };
  const func = (value?: number, immediate = false) => {
    if (typeof value == 'undefined') {
      return current.value;
    } else {
      if (immediate || disable) {
        current.value = value;
        return;
      }

      if (ifRadical) {
        if (Math.abs(value - current.value) < ifRadical) {
          current.value = value;
          return;
        }
      }

      animateObject(current, { value }, options);
    }
  };

  func.gradual = true;

  return func;
}

function animateObject(
  obj: object,
  change: object,
  options: GradualOptions,
): void {
  const { easing, duration, onStep, onEnd } = options;

  $(obj).stop(true, true);
  $(obj).animate(change, {
    easing,
    duration: duration || 5,
    step: (_, e) => {
      if (onStep) onStep(obj);
    },
    complete: () => {
      if (onEnd) onEnd(obj);
    },
  });
}
