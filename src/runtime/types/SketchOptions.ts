import {
  SketchPaneBindings,
  SketchSubPaneOptions,
} from '@core/types/sketch/index.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { AnyPath } from '@core/types/utils.js';
import { PluginCtors } from '@core/internal/types/plugins/Plugin.js';
import { ResourceCtors } from '@core/resources/types/Resource.js';
import { ContextOptions as ToneContextOptions } from 'tone';

export type SketchOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = {
  plugins?: TPlugins;
  resources?: TResources;
  bindings?: SketchPaneBindings<TSettings>;
  breaking?: AnyPath<TSettings>[];
  allBreaking?: boolean;
  ignore?: AnyPath<TSettings>[];
  pane?: {
    hidden?: boolean;
    expanded?: boolean;
    subPanes?: { [id: string]: SketchSubPaneOptions<TSettings> };
  };
  p5?: boolean;
  tone?: boolean | ToneContextOptions;
  boot?: boolean;
};

export const SketchOptions: SketchOptions<any, any> = {
  plugins: {},
  resources: {},
  bindings: {},
  breaking: [],
  pane: {},
  allBreaking: false,
  p5: false,
  tone: false,
  boot: true,
};
