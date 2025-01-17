import { Video } from '@igrajs/base/resources/index.js';
import { WebGLRenderer } from 'three';

export type ThreeConstructor<TWebGLRenderer extends WebGLRenderer> =
  new (parameters: { context?: WebGLRenderingContext }) => TWebGLRenderer;

export type SketchResources = {
  video?: Video[];
  audio?: MediaStream[];
};
