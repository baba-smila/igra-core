import { Ctor, Disposable } from '@core/types/index.js';
import { ResourceOptions } from './ResourceOptions.js';
import { ExtensionFactory, ExtensionInstance } from '@core/internal/types/extensions/index.js';

export type ResourceInstance<TResource extends Resource = any> =
  ExtensionInstance & {
    type: Ctor<TResource>;
    name: string;
  };

export type Resources = {
  [name: string]: Resource;
};

export type Resource<
  TResourceInstance extends ResourceInstance = any,
  TOptions extends ResourceOptions = any,
> = ExtensionFactory<TResourceInstance, TOptions>;

// export type ResourceCtor = Ctor<Resource>;
export type ResourceCtors = {
  [key: string]: Ctor<Resource>;
};

export type ResourcesFromCtors<TResourceCtors extends ResourceCtors> = {
  [key in keyof TResourceCtors]: InstanceType<TResourceCtors[key]>;
};

// export type InferCtorResource<TResourceCtor> =
//   TResourceCtor extends Ctor<infer TResource>
//     ? TResource extends Resource<infer TResourceInstance>
//       ? TResourceInstance
//       : any
//     : any;

export type InferResourceInstance<TResource extends Resource> =
  TResource extends Resource<infer TInstance> ? TInstance : any;

export type ResourceInstances<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceInstance<TResources[key]>;
};
