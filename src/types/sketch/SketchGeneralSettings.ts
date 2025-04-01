import _ from 'lodash';
import { ImageType } from '../ImageType.js';
import { SketchPaneBindings } from './SketchPaneOptions.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import _p5 from 'p5';
import { VideoCodec, VideoType } from '../VideoType.js';

/**
 * Represents the general settings for a sketch.
 */
export type SketchGeneralSettings = {
  /**
   * Settings related to rendering.
   */
  render?: {
    /**
     * Whether to use WebGL for rendering.
     */
    gl?: boolean;
    /**
     * Whether to flush the rendering context.
     */
    flush?: boolean;
  };
  /**
   * Settings related to the dimensions of the sketch.
   */
  dimensions?: {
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
  /**
   * Settings related to animation.
   */
  animation?: {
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
  /**
   * Settings related to exporting the sketch.
   */
  export?: {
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
};

export const SketchGeneralSettings: SketchGeneralSettings = {
  render: {
    gl: false,
    flush: false,
  },
  dimensions: {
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
  },
  animation: {
    animate: true,
    fps: 0,
    loop: true,
    duration: 0,
    totalFrames: 0,
    timeScale: 1,
  },
  export: {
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
  },
};

export const SketchGeneralSettingsBindings: SketchPaneBindings<SketchGeneralSettings> =
  {
    dimensions: {
      inherit: true,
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
    },
    animation: {
      inherit: true,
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
      playbackRate: {
        options: ['throttle', 'fixed', 'synchronized'].toObject(),
      },
    },
    export: {
      inherit: true,
      image: {
        inherit: true,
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
        inherit: true,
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
    },
  };

export const SKETCH_GENERAL_TABS = Object.keys(SketchGeneralSettings);

export function toCanvasSketchSettings(settings: SketchGeneralSettings) {
  // Clone
  const general = _.cloneDeep(settings);

  // Deconstruct
  const { dimensions, animation, render } = general;
  let { gl } = render;
  let { fps, duration } = animation;
  let { width, height } = dimensions;

  // The reason for deleting properties is not to supply canvas-sketch with anything unnecessary
  delete general.dimensions;
  delete general.animation;
  delete general.export;
  delete general.render;
  delete render.gl;
  delete dimensions.width;
  delete dimensions.height;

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
    ...general,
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
