import {
  PaneBindings,
  SketchPaneOptions,
} from '@igrajs/base/types/index.js';
import { WebGLRenderer } from 'three';
import { ThreeConstructor } from './misc.js';
import { SketchSettings } from './SketchSettings.js';

export type IgraOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  plugins?: TPlugins;
  bindings?: PaneBindings<TSettings>;
  pane?: SketchPaneOptions<TSettings>;
  p5?: TP5;
  three?: ThreeConstructor<TWebGLRenderer>;
};

export const IgraOptions: IgraOptions<any, any> = {
  plugins: {},
  bindings: {},
  pane: {},
};
