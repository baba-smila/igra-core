import {
  EmptyEquation,
  Equation,
  EquationResult,
  Equations,
  EquationsResults,
} from './types.js';
import '@igrajs/core/extensions/Number.js';

// TODO: Equations
// Add equation variables - possibility to add controllable variables to equations
// Improve equations appearance and usage
// Functions in equations
declare global {
  interface String {
    toEquation(): Equation;
    calculate(params: object): EquationResult;
  }
}
const _cache: { [key: string]: Equation } = {};
String.prototype.toEquation = function (this: string) {
  if (_cache[this]) return _cache[this];
  const _EquationResult = EquationResult;

  let prepare = this.replaceAll(/(?![.])([A-Za-z_.#]+)/g, (match) => {
    if (match.startsWith('Math.')) return match;
    else return `(params.${match} ?? 0)`;
  });
  const equation = eval(
    `(params) => { return new _EquationResult(${prepare}) };`,
  );

  _cache[this] = equation;

  return equation;
};

String.prototype.calculate = function (
  this: string,
  params: object,
): EquationResult {
  const equation = this.toEquation();

  return equation(params);
};

export function equations<T extends object>(obj: T): Equations<T> {
  let result = {} as Equations<T>;

  for (let key in obj) {
    let value = obj[key];
    if (typeof value == 'object' && !(value instanceof Array)) {
      result[key] = equations(value) as any;
    } else if (typeof value == 'string') {
      if (!value) {
        result[key] = EmptyEquation as any;
      } else {
        result[key] = value.toEquation() as any;
      }
    }
  }

  return result;
}

export function solveEquations<T extends object>(
  equations: Equations<T>,
  params: object,
  // secondRun = false, // Run twice to solve equations that depend on other equations
): EquationsResults<T> {
  let result = {} as EquationsResults<T>;

  for (let key in equations) {
    let equation = equations[key];
    if (typeof equation == 'object') {
      result[key] = solveEquations(equation, params) as any;
    } else if (typeof equation == 'function') {
      result[key] = equation(params) as any;
    }
  }

  return result;

  // if (secondRun) return result;

  // const resultValues = Object.fromEntries(
  //   Object.entries(result).map(([key, result]) => [
  //     key,
  //     (result as EquationResult)?.value,
  //   ]),
  // );

  // return solveEquations(equations, { ...params, ...resultValues }, true);
}
