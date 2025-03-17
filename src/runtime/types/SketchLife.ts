import { SketchInitProps, SketchProps } from './SketchProps.js';

import {
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/types/plugins/Plugin.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';

export type SketchLifeFunction<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = SketchInit<
  TSettings,
  TResources,
  TPlugins,
  | SketchLifeType<TSettings, TPlugins, TResources>
  | SketchRender<TSettings, TPlugins, TResources>
>;

export type SketchLifeType<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = {
  render: SketchRender<TSettings, TPlugins, TResources>;
  resize?: SketchLifeEvent<TSettings, TPlugins, TResources>;
  clean?: SketchLifeEvent<TSettings, TPlugins, TResources>;
};

export type SketchInit<
  TSettings extends SketchSettings,
  TResources extends ResourceCtors = any,
  TPlugins extends PluginCtors = any,
  TReturn = any,
> = (
  props: SketchInitProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  >,
) => TReturn | Promise<TReturn>;

export type SketchRender<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TAsync = false,
> = (
  props?: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  >,
) => TAsync extends true ? Promise<void> : void | Promise<void>;

export type SketchLifeEvent<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = (
  props?: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  >,
) => void;
