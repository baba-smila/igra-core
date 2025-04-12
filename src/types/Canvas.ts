export type Canvas = HTMLCanvasElement | OffscreenCanvas;
export type CanvasType = '2d' | 'webgl' | 'webgl2';
export type GLRenderingContext = WebGLRenderingContext | WebGL2RenderingContext;
export type CanvasContext = CanvasRenderingContext2D | GLRenderingContext;
