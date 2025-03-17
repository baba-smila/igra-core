import { Ctor } from '@core/types/Ctor.js';
import { Plugin, PluginCtors } from './Plugin.js';
import { ExtensionFactoryOptions } from '@core/internal/types/extensions/index.js';

export type PluginOptions = ExtensionFactoryOptions & {
  resource?: string;
};

export const PluginOptions: PluginOptions = {
  ...ExtensionFactoryOptions,
};

export type PluginsOptions<T extends PluginCtors> = {
  [key in keyof T]?: InferCtorPluginOptions<T[key]>;
};

export type InferCtorPluginOptions<TPluginCtor extends Ctor<Plugin>> =
  TPluginCtor extends Ctor<infer TPlugin>
    ? TPlugin extends Plugin<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferPluginOptions<TPlugin extends Plugin> =
  TPlugin extends Plugin<any, infer TOptions> ? TOptions : any;
