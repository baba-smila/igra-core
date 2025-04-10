import { manipulate } from './Canvas.js';

declare global {
  interface HTMLImageElement {
    manipulate(
      action: (d2: CanvasRenderingContext2D, canvas: OffscreenCanvas) => void,
    ): OffscreenCanvas;
  }
}

if (typeof HTMLImageElement !== 'undefined') {
  HTMLImageElement.prototype.manipulate = manipulate<HTMLImageElement>();
}
