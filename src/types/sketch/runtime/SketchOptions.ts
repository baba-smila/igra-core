import { SketchPaneBindings, SketchPaneOptions } from '@core/types/sketch/index.js';
import { WebGLRenderer } from 'three';
import { ThreeConstructor } from './SketchLibs.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { Path } from '@core/types/utils.js';
import { PluginCtors } from '@core/internal/plugins/Plugin.js';
import { ResourceCtors } from '@core/resources/types/Resource.js';

export type SketchOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  plugins?: TPlugins;
  resources?: TResources;
  bindings?: SketchPaneBindings<TSettings>;
  breaking?: (Path<TSettings> | string)[];
  pane?: SketchPaneOptions<TSettings>;
  p5?: TP5;
  three?: ThreeConstructor<TWebGLRenderer>;
};

export const SketchOptions: SketchOptions<any, any> = {
  plugins: {},
  resources: {},
  bindings: {},
  breaking: [],
  pane: {},
};
