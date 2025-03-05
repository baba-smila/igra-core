import { Ctor } from '@core/types/index.js';
import { Resource, ResourceCtor, ResourceCtors } from './Resource.js';

export type ResourceOptions = {
  enable?: boolean;
};

export const ResourceOptions: ResourceOptions = {
  enable: true,
};

export type ResourcesOptions<T extends ResourceCtors> = {
  [key in keyof T]?: InferCtorResourceOptions<T[key]>;
};

export type InferCtorResourceOptions<TResourceCtor extends ResourceCtor> =
  TResourceCtor extends Ctor<infer TResource>
    ? TResource extends Resource<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferResourceOptions<TResource extends Resource> =
  TResource extends Resource<any, infer TOptions> ? TOptions : any;
