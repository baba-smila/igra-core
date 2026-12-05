export function round(value: number, decimals: number) {
  return Number(Math.round(Number(`${value}e${decimals}`)) + 'e-' + decimals);
}

export function defined<T>(...values: Array<T | null | undefined>) {
  for (let i = 0; i < values.length; i++) {
    if (values[i] != null) {
      return values[i];
    }
  }
  return undefined;
}

export function isBrowser() {
  return typeof document !== 'undefined';
}

export function isWebGLContext(
  ctx: unknown,
): ctx is WebGLRenderingContext | WebGL2RenderingContext {
  const context = ctx as Partial<WebGLRenderingContext> | undefined;
  return (
    context &&
    typeof context.clear === 'function' &&
    typeof context.clearColor === 'function' &&
    typeof context.bufferData === 'function'
  );
}

export function is2DContext(ctx: unknown): ctx is CanvasRenderingContext2D {
  const context = ctx as Partial<CanvasRenderingContext2D> | undefined;
  return (
    context &&
    typeof context.save === 'function' &&
    typeof context.scale === 'function' &&
    typeof context.restore === 'function'
  );
}

export function isCanvas(element: unknown): element is HTMLCanvasElement {
  const canvas = element as Partial<HTMLCanvasElement> | undefined;
  return (
    isDOM(element) &&
    typeof canvas?.nodeName === 'string' &&
    /canvas/i.test(canvas.nodeName) &&
    typeof canvas.getContext === 'function'
  );
}

export function isObject(x) {
  return typeof x === 'object' && x !== null;
}

export function isWindow(obj) {
  if (obj == null) {
    return false;
  }

  var o = Object(obj);

  return o === o.window;
}

export function isDOM(val) {
  if (!isObject(val) || !isWindow(window) || typeof window.Node !== 'function') {
    return false;
  }

  return typeof val.nodeType === 'number' && typeof val.nodeName === 'string';
}

export function rightNow() {
  return globalThis.performance?.now?.() ?? Date.now();
}
