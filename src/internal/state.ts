export const isNode = typeof process != 'undefined';
export const isVite = isNode && !!process.env.__VITE;
export const isWindows = isNode && process.platform === 'win32';
export const isServer = isNode && !isVite;
export const isBrowser = typeof window !== 'undefined';
export const _global = typeof global == 'undefined' ? window : global;
