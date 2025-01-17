import { DrawingContext } from '@igrajs/core/index.js';
import { Plugin, PluginAPI } from './plugins.js';
import { WebGLRenderer } from 'three';
import { Props } from './Props.js';
import { SketchSettings } from './SketchSettings.js';
import { SketchResources } from './misc.js';

export type IgraContext<
  TSettings extends SketchSettings = any,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  dContext?: DrawingContext<TP5, TWebGLRenderer>;
  props?: Props<TSettings, TPlugins, TP5, TWebGLRenderer>;
  settings?: TSettings;
  resources?: SketchResources;
  plugin?: {
    instances?: Record<string, Plugin>;
    apis?: Record<string, PluginAPI>;
  };
};
