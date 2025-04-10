import { RenderContext } from '@core/types/class/RenderContext.js';
import { manipulate } from './Canvas.js';

declare global {
  interface HTMLVideoElement {
    manipulate(
      action: (d2: CanvasRenderingContext2D, canvas: OffscreenCanvas) => void,
    ): OffscreenCanvas;
  }
}

if (typeof HTMLVideoElement !== 'undefined') {
  HTMLVideoElement.prototype.manipulate = manipulate<HTMLVideoElement>();
}
