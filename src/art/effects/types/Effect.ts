import { Ctor } from '@igrajs/core/types/index.js';
import { EffectOptions } from './EffectOptions.js';
import { ExtensionFactory } from '@igrajs/core/internal/types/extensions/index.js';
import { EffectInstance } from './EffectInstance.js';

export type Effects = {
  [name: string]: Effect;
};

export type Effect<TOptions extends EffectOptions = EffectOptions> = ExtensionFactory<
  EffectInstance<TOptions>,
  TOptions
>;

export type EffectCtors = {
  [key: string]: Ctor<Effect>;
};

export type EffectsFromCtors<TEffectCtors extends EffectCtors> = {
  [key in keyof TEffectCtors]: InstanceType<TEffectCtors[key]>;
};
