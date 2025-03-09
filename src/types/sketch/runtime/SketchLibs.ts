import { WebGLRenderer } from 'three';

export type ThreeConstructor<
  TWebGLRenderer extends WebGLRenderer = WebGLRenderer,
> = new (params: { context?: WebGLRenderingContext }) => TWebGLRenderer;
