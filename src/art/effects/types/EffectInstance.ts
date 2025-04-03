import { RenderContext } from '@core/runtime/types/index.js';
import { ExtensionInstance } from '@core/internal/types/extensions/index.js';
import { Effect, Effects } from './Effect.js';
import { EffectOptions } from './EffectOptions.js';

export interface EffectInstance<TOptions extends EffectOptions = any>
  extends ExtensionInstance<TOptions> {
  apply(source: RenderContext, target: RenderContext): void;
}

export type InferEffectInstance<TEffect extends Effect> =
  TEffect extends Effect<infer TInstance> ? TInstance : any;

export type EffectInstances<TEffects extends Effects> = {
  [key in keyof TEffects]?: InferEffectInstance<TEffects[key]>;
};
