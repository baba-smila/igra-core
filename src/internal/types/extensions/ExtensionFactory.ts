import { SketchContext } from '@core/runtime/index.js';
import { ExtensionInstance } from './ExtensionInstance.js';
import { ExtensionOptions } from './ExtensionOptions.js';
import { SketchPathOptions } from '@core/types/sketch/SketchPathOptions.js';

/**
 * Represents a factory for creating extension instances.
 *
 * @template TInstance - The type of the extension instance.
 * @template TOptions - The type of the extension options.
 */
export abstract class ExtensionFactory<
  TInstance extends ExtensionInstance<TOptions> = any,
  TOptions extends ExtensionOptions = any,
> {
  /**
   * Initializes the extension.
   * This includes tasks such as loading bindings, etc.
   *
   * @param context - The sketch context.
   * @returns A promise that resolves when initialization is complete.
   */
  abstract init?(context?: SketchContext): Promise<void>;

  /**
   * Creates an instance of the extension.
   * Extensions act as factories for instances.
   *
   * @param context - The sketch context.
   * @returns A promise that resolves to the created extension instance.
   */
  abstract createInstance(context?: SketchContext): Promise<TInstance>;

  /** The name of the extension, specified by the user. */
  abstract name: string;

  /** The options for the extension, set by the runtime. */
  options: TOptions;

  /** The default options for the extension, required for populating the options. */
  abstract defaults: TOptions;

  /**
   * The different path options for the extension.
   * Including bindings and breaking/immediate paths.
   */
  abstract paths?: SketchPathOptions<TOptions>;
}
