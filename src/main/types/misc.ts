import { WebGLRenderer } from 'three';

export type ThreeConstructor<TWebGLRenderer extends WebGLRenderer> =
  new (parameters: { context?: WebGLRenderingContext }) => TWebGLRenderer;
