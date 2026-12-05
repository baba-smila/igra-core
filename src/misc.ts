import _ from 'lodash';
import os from 'os';

export function getNetworkIp() {
  const interfaces = Object.values(os.networkInterfaces());
  
  for (const iface of interfaces) {
    for (const alias of iface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        return alias.address;
      }
    }
  }

  return '127.0.0.1';
}

export function forever() {
  return new Promise(() => {});
}

export function isNullOrUndefined(val: any) {
  return val === null || val === undefined;
}

export async function findValidUrlExtension(basePath: string, ...extensions: string[]) {
  for (const ext of extensions) {
    const filePath = `${basePath}.${ext}`;
    try {
      const response = await fetch(filePath, { method: 'HEAD' });
      if (response.ok) return ext; // Return the first valid extension
    } catch (error) {
      // Ignore errors and continue checking other extensions
    }
  }
  return null; // Return null if no valid extension is found
}

export async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getArray<T>(value: T | T[]): T[] {
  if (!value) return value as T[];

  return Array.isArray(value) ? value : [value];
}

export function objectOrArray<T extends object>(value: T | T[]): T {
  if (!value) return;

  return Array.isArray(value) ? value?.[0] : value;
}

export function defaultTrue(value: boolean | undefined) {
  return value === undefined ? true : value;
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

export function downloadFile(filename: string, content: string | Blob, type: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const link = document.createElement('a');

  link.download = filename;
  link.href = URL.createObjectURL(blob);
  link.dataset.downloadurl = [type, link.download, link.href].join(':');

  const evt = new MouseEvent('click', {
    view: window,
    bubbles: true,
    cancelable: true,
  });

  link.dispatchEvent(evt);
  link.remove();
}
