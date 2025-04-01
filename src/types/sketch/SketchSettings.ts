import { SketchGeneralSettings } from './SketchGeneralSettings.js';
import { d } from '@core/defaults.js';
import {
  InferPluginOptions,
  Plugins,
} from '@core/internal/types/plugins/index.js';
import { InferResourceOptions } from '@core/resources/types/ResourceOptions.js';
import { Resources } from '@core/resources/types/Resource.js';
import { Effects } from '@core/art/effects/types/Effect.js';
import { InferEffectOptions } from '@core/art/effects/types/EffectOptions.js';
import { ColorParam } from '@core/art/style/index.js';

/**
 * Represents the settings for a sketch, including general settings, plugins, resources, and effects.
 *
 * This interface serves as a comprehensive configuration object for defining the behavior and appearance
 * of a sketch. It allows customization of various aspects such as:
 *
 * - General settings: Basic properties like dimensions, render options, animation and export settings.
 * - Plugins: Modular extensions that add functionality to the sketch.
 * - Resources: External assets like images, fonts, or other media used in the sketch.
 * - Effects: Visual effects applied to enhance the appearance of the sketch.
 * - Custom settings defined by the user for each sketch.
 *
 * @template TPlugins - The keys and types of plugins used in the sketch.
 * @template TResources - The keys and types of resources used in the sketch.
 * @template TEffects - The keys and types of effects applied in the sketch.
 */
export interface SketchSettings<
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
  TEffects extends Effects = any,
> {
  /**
   * The name of the sketch - used as a unique identifier for the sketch in a project.
   * Must be unique within the project.
   * @example "Perlin Noise Sketch"
   */
  name?: string;

  /**
   * General settings for the sketch.
   */
  general?: SketchGeneralSettings;

  /**
   * The background color or style of the sketch.
   */
  background?: ColorParam;

  /**
   * Configuration for plugins used in the sketch.
   */
  plugins?: SketchPlugins<TPlugins>;

  /**
   * Configuration for resources (e.g., images, assets) used in the sketch.
   */
  resources?: SketchResources<TResources>;

  /**
   * Configuration for visual effects applied to the sketch.
   */
  effects?: SketchEffects<TEffects>;
}

/**
 * Default settings for a sketch.
 */
export const SketchSettings: SketchSettings = {
  name: null,
  // projection: d(ProjectionOptions),
  general: d(SketchGeneralSettings),
};

/**
 * Represents the configuration for resources used in a sketch.
 *
 * @template TResources - The type of resources.
 */
type SketchResources<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceOptions<TResources[key]>;
};

/**
 * Represents the configuration for plugins used in a sketch.
 *
 * @template TPlugins - The type of plugins.
 */
type SketchPlugins<TPlugins extends Plugins> = {
  [key in keyof TPlugins]?: InferPluginOptions<TPlugins[key]>;
};

/**
 * Represents the configuration for effects applied to a sketch.
 *
 * @template TEffects - The type of effects.
 */
type SketchEffects<TEffects extends Effects> = {
  [key in keyof TEffects]?: InferEffectOptions<TEffects[key]>;
};
