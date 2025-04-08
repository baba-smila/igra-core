export type Canvas = HTMLCanvasElement | OffscreenCanvas;
export type CanvasType = '2d' | 'webgl' | 'webgl2';
export type Context2D<T extends Canvas = Canvas> = T extends HTMLCanvasElement
  ? CanvasRenderingContext2D
  : OffscreenCanvasRenderingContext2D;
export type ContextGL = WebGLRenderingContext | WebGL2RenderingContext;
export type CanvasContext = Context2D | ContextGL;
