import { Ctor } from '@core/types/Ctor.js';
import { IgraPlugin } from './IgraPlugin.js';

export type IgraPluginOptions = {
  enable?: boolean;
};

export const IgraPluginOptions: IgraPluginOptions = {
  enable: true,
};

export type IgraPluginsOptions<T extends object> = {
  [key in keyof T]?: InferCtorPluginOptions<T[key]>;
};

export type InferCtorPluginOptions<TPluginCtor> =
  TPluginCtor extends Ctor<infer TPlugin>
    ? TPlugin extends IgraPlugin<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferPluginOptions<TPlugin> =
  TPlugin extends IgraPlugin<any, infer TOptions> ? TOptions : any;
