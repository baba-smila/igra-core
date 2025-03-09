import { WebGLRenderer } from 'three';
import { SketchInitProps, SketchProps } from './SketchProps.js';

import {
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/plugins/Plugin.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchSettings } from '../SketchSettings.js';

export type SketchLife<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = SketchInit<
  TSettings,
  TResources,
  TPlugins,
  | SketchLifeObject<TSettings, TPlugins, TResources>
  | SketchRender<TSettings, TPlugins, TResources>
>;

export type SketchLifeObject<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> = {
  render: SketchRender<TSettings, TPlugins, TResources>; // Main drawing function
  resize?: SketchLifeEvent<TSettings, TPlugins, TResources>; // What happens on resize
  clean?: SketchLifeEvent<TSettings, TPlugins, TResources>;
  // Apparently has no effect on performance because it is already implemented in Chromium's engine
  // doubleBuffer?: boolean; // If to use double buffering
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
