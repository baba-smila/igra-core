import { SketchGeneralSettings } from './SketchGeneralSettings.js';
import { ProjectionOptions } from '@core/runtime/projection/types.js';
import { d } from '@core/defaults.js';
import {
  InferPluginOptions,
  Plugins,
} from '@core/internal/types/plugins/index.js';
import { InferResourceOptions } from '@core/resources/types/ResourceOptions.js';
import { Resources } from '@core/resources/types/Resource.js';

export type SketchSettings<
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = {
  name?: string; // Sketch name
  general?: SketchGeneralSettings;
  // projection?: ProjectionOptions;
  plugins?: SketchPlugins<TPlugins>;
  resources?: SketchResources<TResources>;
};

export const SketchSettings: SketchSettings = {
  name: null,
  // projection: d(ProjectionOptions),
  general: d(SketchGeneralSettings),
};

type SketchResources<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceOptions<TResources[key]>;
};

type SketchPlugins<TPlugins extends Plugins> = {
  [key in keyof TPlugins]?: InferPluginOptions<TPlugins[key]>;
};
