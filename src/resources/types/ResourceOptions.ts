import { Ctor } from '@igrajs/core/types/index.js';
import { Resource, ResourceCtors } from './Resource.js';
import { ExtensionOptions } from '@igrajs/core/internal/types/extensions/index.js';

export interface ResourceOptions extends ExtensionOptions {
  autoStart?: boolean;
}

export const ResourceOptions: ResourceOptions = {
  ...ExtensionOptions,
  autoStart: true,
};

export type ResourcesOptions<T extends ResourceCtors> = {
  [key in keyof T]?: InferCtorResourceOptions<T[key]>;
};

export type InferCtorResourceOptions<TResourceCtor extends Ctor<Resource>> =
  TResourceCtor extends Ctor<infer TResource>
    ? TResource extends Resource<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferResourceOptions<TResource extends Resource> =
  TResource extends Resource<any, infer TOptions> ? TOptions : any;
