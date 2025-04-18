// // import { randPlusMinus } from '@igrajs/core/misc.js';
// // import { plusMinus } from '@igrajs/core/misc.js';

// const resetEveryConst = 0;

// export function mem<T>(
//   id: string,
//   fn: () => T = null,
//   resetEvery = resetEveryConst,
// ): T {
//   if (!window['memo']) window['memo'] = {};
//   if (resetEvery) {
//     if (!window['memo'][id] || window['memo'][id]['count'] >= resetEvery) {
//       window['memo'][id] = { count: 0, value: fn && fn() };
//     } else {
//       window['memo'][id]['count']++;
//     }
//   }
//   if (!window['memo'][id]) window['memo'][id] = { value: fn && fn() };

//   return window['memo'][id]['value'];
// }

// export function memPlusMinus(
//   id: string,
//   value = 1,
//   resetEvery = resetEveryConst,
// ): number {
//   return mem(`plusMin-${id}`, () => plusMinus(value), resetEvery);
// }

// export function randMemPlusMinus(
//   id: string,
//   min = 0,
//   max = 1,
//   resetEvery = resetEveryConst,
// ): number {
//   return mem(`randPlusMin-${id}`, () => randPlusMinus(min, max), resetEvery);
// }
