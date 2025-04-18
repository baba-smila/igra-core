import { Ctor } from '@igrajs/core/types/index.js';
import { ExtensionInstance } from '@igrajs/core/internal/types/extensions/index.js';
import { Resource, Resources } from './Resource.js';
import { ResourceOptions } from './ResourceOptions.js';

export interface ResourceInstance<
  TResource extends Resource = any,
  TOptions extends ResourceOptions = any,
> extends ExtensionInstance<TOptions> {
  type: Ctor<TResource>;
  start?(): Promise<void>;
  restart?(): Promise<void>;
  pause?(): void;
  stop?(): void;
}

export type InferResourceInstance<TResource extends Resource> =
  TResource extends Resource<infer TInstance> ? TInstance : any;

export type ResourceInstances<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceInstance<TResources[key]>;
};
