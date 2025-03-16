import { SketchPaneBindings } from '@core/types/sketch/index.js';
import { AnyPath } from './utils.js';
import { SketchContext } from '../runtime/class/SketchContext.js';
import { Disposable } from './Disposable.js';

export type Extension<
  TInstance extends Disposable = any,
  TOptions extends ExtensionOptions = any,
> = {
  // Initialize the extension
  // Things such as loading bindings, etc.
  initialize?(context?: SketchContext): Promise<void>;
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
  // Paths that would break the state
  // TODO: Implement this
  breaking?: AnyPath<TOptions>[];
};

export type ExtensionOptions = {
  enable?: boolean;
};

export const ExtensionOptions: ExtensionOptions = {
  enable: true,
};

export interface ExtensionInstance extends Disposable {
  name?: string;
}

export type Extensions<
  TExtension extends Extension<TInstance, TOptions>,
  TInstance extends ExtensionInstance = any,
  TOptions extends ExtensionOptions = any,
> = {
  factories: Record<string, TExtension>;
  instances: Record<string, TInstance>;
};
