import { SketchPaneBindings } from './SketchPaneOptions.js';

export type SketchGeneralSettings = {
  gl?: 'no' | 'yes' | 'yes (flush)';
  dimensions?: {
    width?: number;
    height?: number;
    units?: 'px' | 'in' | 'cm' | 'mm';
    orientation?: 'landscape' | 'portrait';
    pixelsPerInch?: number;
    pixelRatio?: number;
    scaleContext?: boolean;
    scaleToView?: boolean;
    scaleToFit?: boolean;
    styleCanvas?: boolean;
    bleed?: number;
  };
  animation?: {
    animate?: boolean;
    fps?: number;
    loop?: boolean;
    duration?: number;
    totalFrames?: number;
    timeScale?: number;
    // playbackRate?: 'throttle' | 'fixed' | 'synchronized';
  };
  output?: {
    file?: string;
    suffix?: string;
    prefix?: string;
    encoding?: string;
    encodingQuality?: number;
  };
};
// TODO: Wrap this up and make it sweet - maybe call it general settings
export const SketchGeneralSettings: SketchGeneralSettings = {
  gl: 'no',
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
  output: {
    file: '',
    suffix: '',
    prefix: '',
    encoding: 'image/png',
    encodingQuality: 0.95,
  },
};

export const SketchGeneralSettingsBindings: SketchPaneBindings<SketchGeneralSettings> =
  {
    gl: {
      options: ['no', 'yes (no flush)', 'yes (flush)'].toObject(),
    },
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
        max: 600,
      },
      pixelRatio: {
        step: 0.1,
        min: 0,
        max: 10,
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
    output: {
      inherit: true,
      encoding: {
        options: ['image/png', 'image/jpeg', 'image/webp'].toObject(),
      },
    },
  };
