import { SketchContext } from '@core/runtime/index.js';
import { SketchPaneBindings } from '@core/types/sketch/index.js';
import { ExtensionInstance } from './ExtensionInstance.js';
import { ExtensionOptions } from './ExtensionOptions.js';
import { AnyPath } from '@core/types/utils.js';

export type ExtensionFactory<
  TInstance extends ExtensionInstance<TOptions> = any,
  TOptions extends ExtensionOptions = any,
> = {
  // Initialize the extension
  // Things such as loading bindings, etc.
  init?(context?: SketchContext): Promise<void>;
  // Create an instance of the extension
  // Extensions act as factories for instances
  createInstance(context?: SketchContext): Promise<TInstance>;

  // Each has a name specified by the user
  name: string;
  // Options - set by the runtime
  options: TOptions;
  // Default options for the extension - required for populating the options
  defaults: TOptions;
  // Bindings for the extension
  bindings?: SketchPaneBindings<TOptions>;
  // Paths that would break the state - can be patterns as well, therefore it is a string
  breaking?: AnyPath<TOptions>[];
};
