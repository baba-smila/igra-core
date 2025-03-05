import { Ctor } from '@core/types/Ctor.js';
import { Plugin, PluginCtor, PluginCtors } from './Plugin.js';

export type PluginOptions = {
  enable?: boolean;
  resource?: string;
};

export const PluginOptions: PluginOptions = {
  enable: true,
};

export type PluginsOptions<T extends PluginCtors> = {
  [key in keyof T]?: InferCtorPluginOptions<T[key]>;
};

export type InferCtorPluginOptions<TPluginCtor extends PluginCtor> =
  TPluginCtor extends Ctor<infer TPlugin>
    ? TPlugin extends Plugin<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferPluginOptions<TPlugin extends Plugin> =
  TPlugin extends Plugin<any, infer TOptions> ? TOptions : any;
