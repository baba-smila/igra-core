import { ExtensionFactory } from './ExtensionFactory.js';
import { ExtensionOptions } from './ExtensionOptions.js';
import { ExtensionInstance } from './ExtensionInstance.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';

export type ExtensionSet<
  TExtension extends ExtensionFactory<TInstance, TOptions>,
  TInstance extends ExtensionInstance<TOptions> = any,
  TOptions extends ExtensionOptions = any,
> = {
  root: string;
  factories: Record<string, TExtension>;
  instances: Record<string, TInstance>;
  paths: Record<string, SketchPaths<TOptions>>;
};
