import { SketchContext } from '@core/types/sketch/runtime/SketchContext.js';
import { SketchPaneBindings } from '@core/types/sketch/SketchPaneOptions.js';
import { PluginOptions as PluginOptions } from './PluginOptions.js';
import { Ctor, Disposable } from '@core/types/index.js';
import { Extension } from '@core/types/Extension.js';

export type Plugin<
  TAPI extends PluginAPI = any,
  TOptions extends PluginOptions = any,
> = Extension<TOptions> & {
  resourceType?: string;
  createApi(options: TOptions, context?: SketchContext): Promise<TAPI>;
};

export type Plugins = {
  [key: string]: Plugin;
};

export type PluginCtor = Ctor<Plugin>;
export type PluginCtors = {
  [key: string]: PluginCtor;
};

export type PluginsFromCtors<TPluginCtors extends PluginCtors> = {
  [key in keyof TPluginCtors]: InstanceType<TPluginCtors[key]>;
};

export type PluginAPI = Disposable;
export type PluginAPIs<TPlugins extends Plugins> = {
  [key in keyof TPlugins]?: InferPluginAPI<TPlugins[key]>;
};

// export type InferCtorPluginAPI<TPluginCtor> =
//   TPluginCtor extends Ctor<infer TPlugin>
//     ? TPlugin extends Plugin<infer TAPI>
//       ? TAPI
//       : any
//     : any;

export type InferPluginAPI<TPlugin extends Plugin> =
  TPlugin extends Plugin<infer TAPI> ? TAPI : any;
