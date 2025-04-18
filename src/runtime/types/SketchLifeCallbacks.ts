import { EffectCtors } from '@igrajs/core/art/effects/types/Effect.js';
import { SketchInitProps, SketchProps } from './SketchProps.js';

import {
  PluginCtors,
  PluginsFromCtors,
} from '@igrajs/core/internal/types/plugins/Plugin.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@igrajs/core/resources/types/Resource.js';
import { SketchSettings } from '@igrajs/core/types/sketch/SketchSettings.js';

export type SketchLifeFunction<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = SketchInit<
  TSettings,
  TPlugins,
  TResources,
  | SketchLifeCallbacks<TSettings, TPlugins, TResources>
  | SketchRender<TSettings, TPlugins, TResources>
>;

export type SketchLifeCallbacks<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = {
  render: SketchRender<TSettings, TPlugins, TResources>; // Main rendering function
  resize?: SketchLifeCallback<TSettings, TPlugins, TResources>; // What happens on resize
  clean?: SketchLifeCallback<TSettings, TPlugins, TResources>; // Clean up function
  begin?: SketchLifeCallback<TSettings, TPlugins, TResources>; // First frame of the loop
  end?: SketchLifeCallback<TSettings, TPlugins, TResources>; // Last frame of the loop
};

export type SketchInit<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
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

export type SketchLifeCallback<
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
