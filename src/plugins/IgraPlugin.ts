import { IgraContext } from '../main/types/IgraContext.js';
import { PaneBindings } from '@core/types/entities/SketchPaneOptions.js';
import { IgraPluginOptions } from './IgraPluginOptions.js';
import { Ctor, IDisposable } from '@core/types/index.js';

export type IgraPlugin<
  TAPI extends IgraPluginAPI = any,
  TOptions extends IgraPluginOptions = any,
> = {
  loadBindings?(): Promise<void>;
  createApi(options: TOptions, context?: IgraContext): Promise<TAPI>;
  readonly defaults: TOptions;
  readonly options: TOptions;
  readonly bindings?: PaneBindings<TOptions>;
};

export type IgraPluginCtor = Ctor<IgraPlugin>;
export type IgraPluginCtors = {
  [key: string]: IgraPluginCtor;
};

export type IgraPluginAPI = IDisposable;
export type IgraPluginAPIs<TPlugins extends object> = {
  [key in keyof TPlugins]?: InferCtorPluginAPI<TPlugins[key]>;
};

export type InferCtorPluginAPI<TPluginCtor> =
  TPluginCtor extends Ctor<infer TPlugin>
    ? TPlugin extends IgraPlugin<infer TAPI>
      ? TAPI
      : any
    : any;
