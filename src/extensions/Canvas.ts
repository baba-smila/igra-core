import { RenderContext } from '@core/types/class/RenderContext.js';

declare global {
  interface HTMLCanvasElement {
    worker(action: string, writeBack?: boolean): () => Promise<ImageData>;
    manipulate(
      action: (d2: CanvasRenderingContext2D, canvas: OffscreenCanvas) => void,
    ): OffscreenCanvas;
  }

  interface OffscreenCanvas extends HTMLCanvasElement {}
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

  HTML.manipulate = Offscreen.manipulate = manipulate<HTMLCanvasElement>();
}

export function manipulate<T extends { width: number; height: number }>() {
  return function (
    this: T,
    action: (
      this: T,
      d2: CanvasRenderingContext2D,
      canvas: OffscreenCanvas,
    ) => void,
  ) {
    const width = this.width;
    const height = this.height;
    const { canvas, d2 } = RenderContext.createOffscreen(width, height);

    action.call(this, d2, canvas);

    return canvas;
  };
}
