import { manipulate } from './Canvas.js';

declare global {
  interface HTMLImageElement {
    manipulate: ReturnType<typeof manipulate<HTMLImageElement>>;
  }
}

if (typeof HTMLImageElement !== 'undefined') {
  HTMLImageElement.prototype.manipulate = manipulate<HTMLImageElement>();
}
