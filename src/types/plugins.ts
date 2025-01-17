import { Ctor, PaneBindings } from '@igrajs/base/types/index.js';
import { IDisposable } from '@igrajs/base/interfaces/index.js';
import { IgraContext } from './IgraContext.js';

// Sketch settings inferred object
export type PluginSettings<T extends object> = {
  [key in keyof T]?: InferPluginOptions<T[key]>;
};

export type PluginsOptions<T extends object> = {
  [key in keyof T]?: InferPluginOptionsFromCtor<T[key]>;
};

export interface Plugin<
  TAPI extends PluginAPI = any,
  TOptions extends PluginOptions = any,
> {
  loadBindings?(): Promise<void>;
  createApi(options: TOptions, context?: IgraContext): Promise<TAPI>;
  readonly defaults: TOptions;
  readonly options: TOptions;
  readonly bindings?: PaneBindings<TOptions>;
}

export type PluginOptions = {
  enable?: boolean;
};

export const PluginOptions: PluginOptions = {
  enable: true,
};

export type InferPluginAPI<T> =
  T extends Ctor<infer TPlugin>
    ? TPlugin extends Plugin<infer TAPI>
      ? TAPI
      : any
    : any;
export type InferPluginOptionsFromCtor<T> =
  T extends Ctor<infer TPlugin>
    ? TPlugin extends Plugin<any, infer TOptions>
      ? TOptions
      : any
    : any;
export type InferPluginOptions<T> =
  T extends Plugin<any, infer TOptions> ? TOptions : any;

export type PluginAPI = IDisposable;
export type PluginAPIs<T extends object> = {
  [key in keyof T]?: InferPluginAPI<T[key]>;
};
