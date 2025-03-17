/** @preserve @no-export */

import p5 from 'p5';

export type DrawingContext = {
  d2?: CanvasRenderingContext2D;
  gl?: WebGLRenderingContext;
  p: p5;
};
