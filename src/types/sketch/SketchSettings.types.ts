import { ImageType } from '../ImageType.js';
import { SketchPaneBindings } from '@igrajs/core/sketchpane/SketchPane.options.js';
import { VideoCodec, VideoType } from '../VideoType.js';
import { Effects, InferEffectOptions } from '@igrajs/core/art/effects/index.js';
import { Plugins } from '@igrajs/core/internal/types/plugins/Plugin.js';
import { InferPluginOptions } from '@igrajs/core/internal/types/plugins/PluginOptions.js';
import { Resources } from '@igrajs/core/resources/types/Resource.js';
import { InferResourceOptions } from '@igrajs/core/resources/types/ResourceOptions.js';

/**
 * Represents the configuration for resources used in a sketch.
 *
 * @template TResources - The type of resources.
 */
export type SketchResources<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceOptions<TResources[key]>;
};

/**
 * Represents the configuration for plugins used in a sketch.
 *
 * @template TPlugins - The type of plugins.
 */
export type SketchPlugins<TPlugins extends Plugins> = {
  [key in keyof TPlugins]?: InferPluginOptions<TPlugins[key]>;
};

/**
 * Represents the configuration for effects applied to a sketch.
 *
 * @template TEffects - The type of effects.
 */
export type SketchEffects<TEffects extends Effects> = {
  [key in keyof TEffects]?: InferEffectOptions<TEffects[key]>;
};

export type SketchRenderSettings = {
  /**
   * Whether to use WebGL for rendering.
   */
  gl?: boolean;
  /**
   * Whether to create a 2d wrapper for the WebGL context for rendering.
   * Allows using 2D canvas methods on a WebGL context.
   */
  gl2d?: boolean;
  /**
   * Whether to flush the rendering context.
   */
  flush?: boolean;
};

export const SketchRenderSettings: SketchRenderSettings = {
  gl: false,
  gl2d: true,
  flush: false,
};

export const SketchRenderSettingsBindings: SketchPaneBindings<SketchRenderSettings> =
  {};

export type SketchDimensionsSettings = {
  /**
   * The width of the sketch.
   */
  width?: number;
  /**
   * The height of the sketch.
   */
  height?: number;
  /**
   * The units for the dimensions (e.g., pixels, inches, centimeters, etc.).
   */
  units?: 'px' | 'in' | 'cm' | 'mm';
  /**
   * The orientation of the sketch (landscape or portrait).
   */
  orientation?: 'landscape' | 'portrait';
  /**
   * The number of pixels per inch.
   */
  pixelsPerInch?: number;
  /**
   * The pixel ratio for high-DPI displays.
   */
  pixelRatio?: number;
  /**
   * Whether to scale the rendering context.
   */
  scaleContext?: boolean;
  /**
   * Whether to scale the sketch to fit the view.
   */
  scaleToView?: boolean;
  /**
   * Whether to scale the sketch to fit within the container.
   */
  scaleToFit?: boolean;
  /**
   * Whether to apply a css style to the canvas element.
   */
  styleCanvas?: boolean;
  /**
   * The bleed area around the sketch.
   */
  bleed?: number;
};

export const SketchDimensionsSettings: SketchDimensionsSettings = {
  width: 0,
  height: 0,
  units: 'px',
  orientation: 'landscape',
  pixelsPerInch: 72,
  bleed: 0,
  pixelRatio: window.devicePixelRatio,
  scaleContext: true,
  scaleToView: false,
  scaleToFit: true,
  styleCanvas: true,
};

export const SketchDimensionsSettingsBindings: SketchPaneBindings<SketchDimensionsSettings> =
  {
    width: {
      step: 1,
      min: 0,
      max: 2000,
    },
    height: {
      step: 1,
      min: 0,
      max: 2000,
    },
    orientation: {
      options: ['landscape', 'portrait'].toObject(),
    },
    units: {
      options: ['px', 'in', 'cm', 'mm', 'pt', 'pc'].toObject(),
    },
    pixelsPerInch: {
      step: 1,
      min: 0,
      max: 300,
    },
    pixelRatio: {
      step: 1,
      min: 0,
      max: 5,
    },
  };

export type SketchAnimationSettings = {
  /**
   * Whether the sketch should animate.
   */
  animate?: boolean;
  /**
   * The frames per second for the animation.
   */
  fps?: number;
  /**
   * Whether the animation should loop.
   */
  loop?: boolean;
  /**
   * The duration of the animation in seconds.
   * If both duration and totalFrames are provided, duration will be used.
   */
  duration?: number;
  /**
   * The total number of frames in the animation.
   * This is used if duration is not provided.
   * If both duration and totalFrames are provided, duration will be used.
   */
  totalFrames?: number;
  /**
   * The time scale for the animation.
   * This is used to control the speed of the animation.
   * A value of 1 means normal speed, 0.5 means half speed, and 2 means double speed.
   */
  timeScale?: number;
  // playbackRate?: 'throttle' | 'fixed' | 'synchronized';
};

export const SketchAnimationSettings: SketchAnimationSettings = {
  animate: true,
  fps: 0,
  loop: true,
  duration: 0,
  totalFrames: 0,
  timeScale: 1,
};

export const SketchAnimationSettingsBindings: SketchPaneBindings<SketchAnimationSettings> =
  {
    fps: {
      step: 1,
      min: 0,
      max: 100,
    },
    duration: {
      step: 1,
      min: 0,
      max: 10000,
    },
    totalFrames: {
      step: 1,
      min: 0,
      max: 100000,
    },
  };

export type SketchExportSettings = {
  /**
   * Settings for exporting images.
   */
  image?: {
    /**
     * The type of image to export (e.g., PNG, JPEG).
     */
    type?: ImageType;
    /**
     * The quality of the exported image (0-100).
     */
    quality?: number;
  };
  /**
   * Settings for exporting videos.
   */
  video?: {
    /**
     * The frames per second for the exported video.
     */
    fps?: number;
    /**
     * The type of video to export (e.g., MP4, WebM).
     */
    type?: VideoType;
    /**
     * The codec to use for the exported video.
     */
    codec?: VideoCodec;
    /**
     * The audio bitrate in kilobits per second.
     */
    audioKBitsPerSecond?: number;
    /**
     * The video bitrate in megabits per second.
     */
    videoMBitsPerSecond?: number;
    /**
     * The audio sample rate in Hz.
     */
    sampleRate?: number;
  };
};

export const SketchExportSettings: SketchExportSettings = {
  image: {
    type: 'png',
    quality: 100,
  },
  video: {
    fps: 0,
    type: 'mp4',
    codec: 'vp9',
    audioKBitsPerSecond: 1024,
    videoMBitsPerSecond: 15,
    sampleRate: 48000,
  },
};

export const SketchExportSettingsBindings: SketchPaneBindings<SketchExportSettings> =
  {
    image: {
      quality: {
        step: 1,
        min: 0,
        max: 100,
      },
      type: {
        options: ImageType.toObject(),
      },
    },
    video: {
      fps: {
        step: 1,
        min: 0,
        max: 100,
      },
      type: {
        options: VideoType.toObject(),
      },
      codec: {
        options: VideoCodec.toObject(),
      },
      audioKBitsPerSecond: {
        options: [32, 64, 128, 256, 512, 1024, 2048, 4096, 8192].toObject(),
      },
      videoMBitsPerSecond: {
        step: 1,
        min: 1,
        max: 20,
      },
      sampleRate: {
        options: [8000, 11025, 22050, 44100, 48000, 96000].toObject(),
      },
    },
  };
