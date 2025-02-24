import { Ctor, IDisposable } from '@core/types/index.js';

export type IgraResources = {
  [name: string]: Resource;
};

export type Resource<
  TResourceConsume extends ResourceConsume = any,
  TOptions extends ResourceOptions = any,
> = {
  readonly options: TOptions;

  consume(options: TOptions): TResourceConsume;
};

export type IgraResourceCtor = Ctor<Resource>;
export type IgraResourceCtors = {
  [key: string]: IgraResourceCtor;
};

export type ResourceConsume = IDisposable;

export type ResourceOptions = {
  enable?: boolean;
};

export const ResourceOptions: ResourceOptions = {
  enable: true,
};

export type InferCtorResource<TResourceCtor> =
  TResourceCtor extends Ctor<infer TResource>
    ? TResource extends Resource<infer TResourceConsume>
      ? TResourceConsume
      : any
    : any;

export type InferCtorResourceOptions<TResourceCtor> =
  TResourceCtor extends Ctor<infer TResource>
    ? TResource extends Resource<any, infer TOptions>
      ? TOptions
      : any
    : any;

export type InferResourceOptions<TResource> =
  TResource extends Resource<any, infer TOptions> ? TOptions : any;
