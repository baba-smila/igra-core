import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

declare global {
  interface HTMLCanvasElement {
    worker(action: string, writeBack?: boolean): () => Promise<ImageData>;
    manipulate: ReturnType<typeof manipulate<HTMLCanvasElement>>;
  }

  interface OffscreenCanvas {
    worker(action: string, writeBack?: boolean): () => Promise<ImageData>;
    manipulate: ReturnType<typeof manipulate<OffscreenCanvas>>;
  }
}

if (typeof HTMLCanvasElement !== 'undefined') {
  const HTML = HTMLCanvasElement.prototype;
  const Offscreen = OffscreenCanvas.prototype;

  HTML.worker = Offscreen.worker = function (
    this: HTMLCanvasElement,
    action: string,
    writeBack?: boolean,
  ) {
    const width = this.width;
    const height = this.height;
    const context = this.getContext('2d');

    return context.worker(width, height, action, writeBack);
  };

  HTML.manipulate = manipulate<HTMLCanvasElement>();
  Offscreen.manipulate = manipulate<OffscreenCanvas>();
}

export function manipulate<T extends { width: number; height: number }>() {
  return function (
    this: T,
    action: (
      self: T,
      d2: CanvasRenderingContext2D,
      canvas: OffscreenCanvas,
    ) => void,
  ) {
    const width = this.width;
    const height = this.height;
    const { canvas, d2 } = RenderContext.createOffscreen(width, height);

    action(this, d2, canvas);

    return canvas;
  };
}
