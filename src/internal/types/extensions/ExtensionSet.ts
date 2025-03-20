import { ExtensionFactory } from './ExtensionFactory.js';
import { ExtensionFactoryOptions } from './ExtensionFactory.options.js';
import { ExtensionInstance } from './ExtensionInstance.js';

export type ExtensionSet<
  TExtension extends ExtensionFactory<TInstance, TOptions>,
  TInstance extends ExtensionInstance = any,
  TOptions extends ExtensionFactoryOptions = any,
> = {
  root: string;
  factories: Record<string, TExtension>;
  instances: Record<string, TInstance>;
};
