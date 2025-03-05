import { WebGLRenderer } from 'three';
import { SketchProps } from './SketchProps.js';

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
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> =
  // Full sketch life object
  | SketchLifeObject<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>
  // Or the init function - which will return the rest of the life object (or just the render function)
  | MainSketchInit<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>;

export type SketchLifeObject<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  preload?: SketchPreload<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>; // Preload assets
  init?: SketchInit<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>; // Occures at the beginning and with any settings change
  render: SketchRender<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>; // Main drawing function
  events?: SketchLifeEvent<
    TSettings,
    TPlugins,
    TResources,
    TP5,
    TWebGLRenderer
  >; // Event subscriptions
  resize?: SketchLifeEvent<
    TSettings,
    TPlugins,
    TResources,
    TP5,
    TWebGLRenderer
  >; // What happens on resize
  clean?: SketchLifeEvent<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>;
  doubleBuffer?: boolean; // If to use double buffering
};

export type MainSketchInit<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = SketchInit<
  TSettings,
  TPlugins,
  TResources,
  TP5,
  TWebGLRenderer,
  | SketchLifeObject<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>
  | SketchRender<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>
>;

export type SketchInit<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TReturn = any,
> = (
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    TP5,
    TWebGLRenderer
  > & {
    first: boolean;
  },
) => TReturn | Promise<TReturn>;

export type SketchPreload<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = (
  props?: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    TP5,
    TWebGLRenderer
  >,
) => void | Promise<void>;

export type SketchRender<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TAsync = false,
> = (
  props?: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    TP5,
    TWebGLRenderer
  >,
) => TAsync extends true ? Promise<void> : void | Promise<void>;

export type SketchLifeEvent<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = (
  props?: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    TP5,
    TWebGLRenderer
  >,
) => void;

export const SketchLifeObject: SketchLifeObject<any, any> = {
  events: null,
  preload: null,
  init: null,
  render: null,
  resize: null,
  clean: null,
  doubleBuffer: false,
};
