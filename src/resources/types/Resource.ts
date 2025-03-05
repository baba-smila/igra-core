import { Ctor, Disposable } from '@core/types/index.js';
import { ResourceOptions } from './ResourceOptions.js';
import { Extension } from '@core/types/Extension.js';

export type ResourceInstance = Disposable & {
  type: string;
  name: string;
};

export type Resources = {
  [name: string]: Resource;
};

export type Resource<
  TResourceInstance extends ResourceInstance = any,
  TOptions extends ResourceOptions = any,
> = Extension<TOptions> & {
  type: string;
  name: string;

  createInstance(options: TOptions): Promise<TResourceInstance>;
};

export type ResourceCtor = Ctor<Resource>;
export type ResourceCtors = {
  [key: string]: ResourceCtor;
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
