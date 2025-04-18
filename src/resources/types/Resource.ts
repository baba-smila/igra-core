import { Ctor } from '@igrajs/core/types/index.js';
import { ResourceOptions } from './ResourceOptions.js';
import { ExtensionFactory } from '@igrajs/core/internal/types/extensions/index.js';
import { ResourceInstance } from './ResourceInstance.js';

export type Resources = {
  [name: string]: Resource;
};

export abstract class Resource<
  TResourceInstance extends ResourceInstance = any,
  TOptions extends ResourceOptions = any,
> extends ExtensionFactory<TResourceInstance, TOptions> {}

export type ResourceCtors = {
  [key: string]: Ctor<Resource>;
};

export type ResourcesFromCtors<TResourceCtors extends ResourceCtors> = {
  [key in keyof TResourceCtors]: InstanceType<TResourceCtors[key]>;
};
