import { manipulate } from './Canvas.js';

declare global {
  interface HTMLVideoElement {
    manipulate: ReturnType<typeof manipulate<HTMLVideoElement>>;
  }
}

if (typeof HTMLVideoElement !== 'undefined') {
  HTMLVideoElement.prototype.manipulate = manipulate<HTMLVideoElement>();
}
