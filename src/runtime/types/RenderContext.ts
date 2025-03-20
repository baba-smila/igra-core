/** @preserve @no-export */

import p5 from 'p5';

export type RenderContext = {
  d2?: CanvasRenderingContext2D;
  gl?: WebGLRenderingContext;
  p: p5;
};
