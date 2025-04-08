import {
  SketchAnimationSettings,
  SketchAnimationSettingsBindings,
  SketchDimensionsSettings,
  SketchDimensionsSettingsBindings,
  SketchExportSettings,
  SketchExportSettingsBindings,
  SketchRenderSettings,
  SketchRenderSettingsBindings,
} from './SketchSettings.types.js';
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
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import _ from 'lodash';
import { SketchPathOptions } from './SketchPathOptions.js';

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
   * The background color or style of the sketch.
   */
  background?: ColorParam;

  /**
   * Settings related to the dimensions of the sketch.
   */
  dimensions?: SketchDimensionsSettings;

  /**
   * Settings related to rendering.
   */
  render?: SketchRenderSettings;

  /**
   * Settings related to animation.
   */
  animation?: SketchAnimationSettings;

  /**
   * Settings related to exporting the sketch.
   */
  export?: SketchExportSettings;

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
  animation: d(SketchAnimationSettings),
  dimensions: d(SketchDimensionsSettings),
  render: d(SketchRenderSettings),
  export: d(SketchExportSettings),
};

export const SketchSettingsPaths: SketchPathOptions = {
  bindings: {
    '^name': {
      disabled: true,
    },
    animation: { inherit: true, ...SketchAnimationSettingsBindings },
    dimensions: { inherit: true, ...SketchDimensionsSettingsBindings },
    render: { inherit: true, ...SketchRenderSettingsBindings },
    export: { inherit: true, ...SketchExportSettingsBindings },
  },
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

/** Convert a SketchSettings object to a canvas-sketch settings object */
export function settingsToCSSettings(settings: SketchSettings) {
  // Clone
  settings = _.cloneDeep(settings);

  // Deconstruct
  const { dimensions, animation, render } = settings;
  let { gl } = render;
  let { fps, duration } = animation;
  let { width, height } = dimensions;

  // The reason for deleting properties is not to supply canvas-sketch with anything unnecessary
  delete settings.dimensions;
  delete settings.animation;
  delete settings.export;
  delete settings.render;
  delete render.gl;
  delete dimensions.width;
  delete dimensions.height;
  delete animation.fps;
  delete animation.duration;

  // If zero, then undefined
  duration = duration || undefined;
  fps = fps || undefined;

  // Either duration or totalFrames should be provided - or neither
  const totalFrames = !!duration
    ? undefined
    : animation.totalFrames || undefined;

  // Playback rate is set to throttle if fps is provided
  // Otherwise, it is the maximum possible by providing undefined for both fps and playbackRate
  let playbackRate = undefined;
  if (fps) playbackRate = 'throttle';

  // First construct the canvas-sketch settings object
  const canvasSettings = {
    ...settings,
    fps,
    playbackRate,
    context: gl ? 'webgl' : '2d',
    flush: !!render?.flush,
    hotkeys: false,
  } as CanvasSketchSettings;

  // Set dimensions if they are provided
  if (width || height)
    canvasSettings.dimensions = [
      width || window.innerWidth,
      height || window.innerHeight,
    ];
  // Remove units if dimensions are not provided
  else delete dimensions.units;

  // Assign the rest of the settings
  Object.assign(canvasSettings, {
    ...dimensions,
    ...{
      ...animation,
      duration,
      totalFrames,
    },
  });

  return canvasSettings;
}
