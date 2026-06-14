import { ExtensionInstance } from '@igrajs/core/internal/types/extensions/index.js';
import { Effect, Effects } from './Effect.js';
import { EffectOptions } from './EffectOptions.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

export interface EffectInstance<
  TOptions extends EffectOptions = any,
> extends ExtensionInstance<TOptions> {
  apply(source: RenderContext, target: RenderContext): void;
}

export type InferEffectInstance<TEffect extends Effect> =
  TEffect extends Effect<infer TInstance> ? TInstance : any;

export type EffectInstances<TEffects extends Effects> = {
  [key in keyof TEffects]?: InferEffectInstance<TEffects[key]>;
};
