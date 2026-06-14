import { PluginOptions as PluginOptions } from './PluginOptions.js';
import { Ctor } from '@igrajs/core/types/index.js';
import {
  ExtensionFactory,
  ExtensionInstance,
} from '@igrajs/core/internal/types/extensions/index.js';
import { Resource } from '@igrajs/core/resources/types/Resource.js';

export abstract class Plugin<
  TAPI extends PluginAPI<TOptions> = any,
  TOptions extends PluginOptions = any,
> extends ExtensionFactory<TAPI, TOptions> {
  abstract resourceType?: Ctor<Resource> | Ctor<Resource>[];
}

export type Plugins = {
  [key: string]: Plugin;
};

export type PluginCtors = {
  [key: string]: Ctor<Plugin>;
};

export type PluginsFromCtors<TPluginCtors extends PluginCtors> = {
  [key in keyof TPluginCtors]: InstanceType<TPluginCtors[key]>;
};

export interface PluginAPI<
  TOptions extends PluginOptions = any,
> extends ExtensionInstance<TOptions> {}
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
