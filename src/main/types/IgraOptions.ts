import { PaneBindings, SketchPaneOptions } from '@core/types/entities/index.js';
import { WebGLRenderer } from 'three';
import { ThreeConstructor } from './misc.js';
import { SketchSettings } from '@core/types/entities/SketchSettings.js';
import { Path } from '@core/types/utils.js';
import { IgraPluginCtors } from '@core/plugins/IgraPlugin.js';
import { IgraResourceCtors } from '@core/resources/types/Resource.js';

export type IgraOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends IgraPluginCtors = any,
  TResources extends IgraResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  plugins?: TPlugins;
  resources?: TResources;
  bindings?: PaneBindings<TSettings>;
  breaking?: (Path<TSettings> | string)[];
  pane?: SketchPaneOptions<TSettings>;
  p5?: TP5;
  three?: ThreeConstructor<TWebGLRenderer>;
};

export const IgraOptions: IgraOptions<any, any> = {
  plugins: {},
  resources: {},
  bindings: {},
  breaking: [],
  pane: {},
};
