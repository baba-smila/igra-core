import { SketchSettings } from '@core/types/sketch/index.js';
import {
  PluginCtors,
  PluginsFromCtors,
} from '../internal/types/plugins/index.js';
import { defaults } from '@core/defaults.js';
import { documentReady } from '@core/dom.js';
import { banner } from '@core/internal/banner.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchContext } from './class/SketchContext.js';
import { SketchLifeFunction } from './types/SketchLifeCallbacks.js';
import { SketchOptions } from './types/SketchOptions.js';
import logger from '../internal/logger.js';
import {
  EffectCtors,
  EffectsFromCtors,
} from '@core/art/effects/types/Effect.js';
// import { enableWebGLCanvas } from '@core/gl2d';

// TODO: Composition layering - create a layering system for sketches - with an option to import and export igra runtimes as layers
// PROJECT: Scenes - ability to create multiple scenes depending on the sketch time/frame - with an option to import and export igra runtimes as scenes
// PROJECT: Effects - create global effects for sketches - provided in options
// PROJECT: Video audio export - using canvas and audio resources

/**
 * The `sketch` function serves as the main entry point for creating and managing a sketch in the framework.
 * It initializes the sketch runtime, applies default settings, and sets up the lifecycle of the sketch.
 * This function is highly extensible, allowing developers to define plugins, resources, and effects
 * to customize the behavior of their sketches.
 *
 * @template TSettings - The type of the settings object, which extends `SketchSettings` and includes
 * plugins, resources, and effects.
 * @template TPlugins - The type of the plugin constructors, defaulting to `any`.
 * @template TResources - The type of the resource constructors, defaulting to `any`.
 * @template TEffects - The type of the effect constructors, defaulting to `any`.
 *
 * @param {TSettings} settings - The settings object for the sketch. This includes configuration
 * for plugins, resources, and effects, as well as other sketch-specific options.
 * @param {SketchLifeFunction<TSettings, TPlugins, TResources>} lifeFunc - The lifecycle function
 * that defines the behavior of the sketch. This function is executed during the sketch's runtime.
 * It receives all of the properties of the sketch, including the render context, the settings and many other properties related to the sketch.
 * It is responsible for setting up the sketch's behavior, rendering logic, and any other custom functionality.
 * It must return either a SketchLife object or a render function.
 * The SketchLife object can contain callbacks for different events in the sketch lifecycle - render, resize, start, end and clean.
 * @param {SketchOptions<TSettings, TPlugins, TResources, TEffects>} [options] - Optional configuration
 * for the sketch. This includes additional options such as bootstrapping behavior, global effects,
 * and other runtime-specific settings.
 *
 * @returns {Promise<SketchLife>} - A promise that resolves to the `SketchLife` object, which represents the lifecycle of the sketch.
 * This object provides methods to control the execution and management of the sketch.
 * It is used internally to manage the sketch's lifecycle and interactions with the framework.
 *
 * @throws {Error} - Throws an error if the `settings` object or `lifeFunc` is not provided.
 *
 * @example
 * // TODO: Implement an example of how to use the sketch function.
 */
export async function sketch<
  TSettings extends SketchSettings<
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    EffectsFromCtors<TEffects>
  >, // Settings object
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TEffects extends EffectCtors = any,
>(
  settings: TSettings, // Settings object
  lifeFunc: SketchLifeFunction<TSettings, TPlugins, TResources>,
  options?: SketchOptions<TSettings, TPlugins, TResources, TEffects>,
) {
  try {
    // FIX: Fix browser assets issue in Windows
    // await banner(true);
  } catch {}

  // Validate variables
  if (!settings) throw new Error('The settings object is required.');
  if (!lifeFunc) throw new Error('A life function is required.');

  // Apply defaults
  options = options ?? {};
  defaults(options, SketchOptions);
  if (typeof DEFAULTS.options != 'undefined')
    defaults(options, DEFAULTS.options);

  defaults(settings, SketchSettings);
  if (typeof DEFAULTS != 'undefined') defaults(settings, DEFAULTS as any);

  const context = new SketchContext(settings, options, lifeFunc);

  const { life } = context;

  if (options.boot) window['BOOT'] = () => life.execute();

  return life;
}
