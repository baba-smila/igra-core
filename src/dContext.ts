/** @preserve @no-export */

import p5 from 'p5';
import { WebGLRenderer } from 'three';

export type DrawingContext<
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  d2?: CanvasRenderingContext2D;
  d3?: CanvasRenderingContext2D;
  gl?: WebGLRenderingContext;
  p: p5;
  three?: TWebGLRenderer;
};
