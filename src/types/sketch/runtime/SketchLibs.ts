import { WebGLRenderer } from 'three';

export type LibCtors = {

}

export type ThreeConstructor<TWebGLRenderer extends WebGLRenderer> =
  new (parameters: { context?: WebGLRenderingContext }) => TWebGLRenderer;
