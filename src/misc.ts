import _ from 'lodash';

export async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function arrayOrObject<T extends object>(value: T | T[]): T[] {
  if (!value) return [];

  return Array.isArray(value) ? value : [value];
}

export function objectOrArray<T extends object>(value: T | T[]): T {
  if (!value) return;

  return Array.isArray(value) ? value?.[0] : value;
}

export function defaultTrue(value: boolean | undefined) {
  return value === undefined ? true : value;
}

export function plusMinus(value = 1): number {
  return Math.random() > 0.5 ? value : -value;
}

export function randPlusMinus(min = 0, max = 1): number {
  return plusMinus(_.random(min, max));
}

export async function promisedTimeout<T>(
  asyncFunction: () => Promise<T>,
  ms: number,
): Promise<T | null> {
  return Promise.race([
    asyncFunction(),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

// export function createScriptWorker(script: Function) {
//   var blobURL = URL.createObjectURL(
//     new Blob(['(', script.toString(), ')()'], {
//       type: 'application/javascript',
//     }),
//   );

//   return new Worker(blobURL);
// }

// export function downloadObjAsJsonFile(filename: string, obj: object): void {
//   const blob = new Blob([JSON.stringify(obj, null, 4)], {
//     type: 'text/json',
//   });
//   const link = document.createElement('a');

//   link.download = `${filename}.json`;
//   link.href = URL.createObjectURL(blob);
//   link.dataset.downloadurl = ['text/json', link.download, link.href].join(':');

//   const evt = new MouseEvent('click', {
//     view: window,
//     bubbles: true,
//     cancelable: true,
//   });

//   link.dispatchEvent(evt);
//   link.remove();
// }
