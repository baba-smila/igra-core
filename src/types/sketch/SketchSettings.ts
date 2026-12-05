import {
  SketchAnimationSettings,
  SketchAnimationSettingsBindings,
  SketchDimensionsSettings,
  SketchDimensionsSettingsBindings,
  SketchExportSettings,
  SketchExportSettingsBindings,
  SketchPlugins,
  SketchResources,
} from './SketchSettings.types.js';
import { d } from '@igrajs/core/defaults.js';
import { Plugins } from '@igrajs/core/internal/types/plugins/index.js';
import { Resources } from '@igrajs/core/resources/types/Resource.js';
import { ColorParam } from '@igrajs/core/art/style/index.js';
import { CanvasSketchSettings } from '../../runtime/csketch/types.js';
import _ from 'lodash';
import { SketchPaths } from './SketchPaths.js';

export const RUNTIME_ROOTS = ['resources', 'plugins', 'effects'];
export const CANVAS_ROOTS = ['dimensions', 'animation', 'render', 'export'];
export const BUILTIN_ROOTS = ['name', 'gl', 'svg', 'seed', 'vertical', 'animate', 'background'];
export const SYSTEM_ROOTS = [...BUILTIN_ROOTS, ...RUNTIME_ROOTS, ...CANVAS_ROOTS];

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
// TODO: Flip render
export interface SketchSettings<
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> {
  [key: string]: any;

  /**
   * The name of the sketch - used as a unique identifier for the sketch in a project.
   * Must be unique within the project.
   * @example "Perlin Noise Sketch"
   */
  name?: string;

  /**
   * Weather to use WebGL canvas for rendering.
   * If true, the sketch will be rendered using WebGL.
   * If false, the sketch will be rendered using a 2D canvas.
   */
  gl?: boolean;

  /**
   * Capture 2D drawing calls for best-effort SVG still export.
   * Enable before the sketch starts; WebGL and p5 drawing are not captured.
   */
  svg?: boolean;

  /** Seed for the opt-in random function supplied in sketch props. */
  seed?: string | number;

  /**
   * Whether the sketch should be displayed in a vertical orientation.
   */
  vertical?: boolean;

  /**
   * Whether the sketch should animate.
   */
  animate?: boolean;

  /**
   * The background color or style of the sketch.
   */
  background?: ColorParam;

  /**
   * Settings related to the dimensions of the sketch.
   */
  dimensions?: SketchDimensionsSettings;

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
}

/**
 * Default settings for a sketch.
 */
export const SketchSettings: SketchSettings = {
  name: null,
  gl: false,
  svg: false,
  seed: '0',
  vertical: false,
  animate: false,
  background: '',
  // projection: d(ProjectionOptions),
  animation: d(SketchAnimationSettings),
  dimensions: d(SketchDimensionsSettings),
  export: d(SketchExportSettings),
};

export const SketchSettingsPaths: SketchPaths = {
  breaking: ['animate', 'gl', 'seed', 'svg', 'animation.*', 'dimensions.*', 'render.*'],
  bindings: {
    name: {
      disabled: true,
    },
    vertical: {
      disabled: true,
    },
    animation: SketchAnimationSettingsBindings,
    dimensions: SketchDimensionsSettingsBindings,
    export: SketchExportSettingsBindings,
  },
};

/** Convert a SketchSettings object to a canvas-sketch settings object */
export function sketchSettingsToCsSettings(settings: SketchSettings) {
  // Clone
  settings = _.cloneDeep(settings);

  // Deconstruct
  const { gl, svg, animate, dimensions, animation } = settings;
  let { fps, duration } = animation;
  let { width, height } = dimensions;

  // The reason for deleting properties is not to supply canvas-sketch with anything unnecessarys
  delete settings.dimensions;
  delete settings.animation;
  delete settings.export;
  delete dimensions.width;
  delete dimensions.height;
  delete animation.fps;
  delete animation.duration;

  // If zero, then undefined
  duration = duration || undefined;
  fps = fps || undefined;

  // Either duration or totalFrames should be provided - or neither
  const totalFrames = !!duration ? undefined : animation.totalFrames || undefined;

  // Playback rate is set to throttle if fps is provided
  // Otherwise, it is the maximum possible by providing undefined for both fps and playbackRate
  let playbackRate = undefined;
  if (fps) playbackRate = 'throttle';

  const widthHeight =
    width || height ? [width || window.innerWidth, height || window.innerHeight] : undefined;

  // First construct the canvas-sketch settings object
  return {
    ...dimensions,
    ...animation,
    animate,
    svg,
    dimensions: widthHeight,
    units: widthHeight && dimensions.units,
    fps,
    playbackRate,
    context: gl ? 'webgl' : '2d',
    hotkeys: false,
    duration,
    totalFrames,
  } as CanvasSketchSettings;
}
