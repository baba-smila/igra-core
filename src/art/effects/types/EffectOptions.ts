import { Ctor } from '@igrajs/core/types/index.js';
import { Effect, EffectCtors } from './Effect.js';
import { ExtensionOptions } from '@igrajs/core/internal/types/extensions/index.js';

export interface EffectOptions extends ExtensionOptions {}

export const EffectOptions: EffectOptions = {
  ...ExtensionOptions,
};

export type EffectsOptions<T extends EffectCtors> = {
  [key in keyof T]?: InferCtorEffectOptions<T[key]>;
};

export type InferCtorEffectOptions<TEffectCtor extends Ctor<Effect>> =
  TEffectCtor extends Ctor<infer TEffect>
    ? TEffect extends Effect<infer TOptions>
      ? TOptions
      : any
    : any;

export type InferEffectOptions<TEffect extends Effect> =
  TEffect extends Effect<infer TOptions> ? TOptions : any;
