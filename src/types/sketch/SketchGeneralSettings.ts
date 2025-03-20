import { SketchPaneBindings } from './SketchPaneOptions.js';

export type SketchGeneralSettings = {
  width?: number;
  height?: number;
  animate?: boolean;
  fps?: number;
  loop?: boolean;
  gl?: boolean;
  flush?: boolean;
  duration?: number;
  dimensions?: {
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
  // Dimensions related
  width: 0,
  height: 0,
  animate: true,
  fps: 0,
  loop: true,
  duration: 0,
  gl: false,
  flush: true,
  dimensions: {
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
  // Animation related
  animation: {
    // playbackRate: 'fixed',
    totalFrames: 0,
    timeScale: 1,
  },
  // Export related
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
    dimensions: {
      inherit: true,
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
