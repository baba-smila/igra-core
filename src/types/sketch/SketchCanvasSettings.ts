export type SketchCanvasSettings = {
  dimensions?: {
    units?: 'px' | 'in' | 'cm' | 'mm';
    orientation?: 'landscape' | 'portrait';
    width?: number;
    height?: number;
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
    playing?: boolean;
    loop?: boolean;
    duration?: number;
    totalFrames?: number;
    playbackRate?: 'throttle' | 'fixed' | 'synchronized';
    timeScale?: number;
  };
  export?: {
    file?: string;
    suffix?: string;
    prefix?: string;
    encoding?: string;
    encodingQuality?: number;
  };
  render?: {
    context?: '2d' | 'webgl';
    flush?: boolean;
  };
};
// TODO: Wrap this up and make it sweet
export const SketchCanvasSettings: SketchCanvasSettings = {
  // Dimensions related
  dimensions: {
    units: 'px',
    orientation: 'landscape',
    width: 0,
    height: 0,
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
    animate: true,
    playing: true,
    fps: 30,
    playbackRate: 'fixed',
    duration: 0,
    loop: true,
    totalFrames: 0,
    timeScale: 1,
  },
  // Render related
  render: {
    context: '2d',
    flush: true,
  },
  // Export related
  export: {
    file: '',
    suffix: '',
    prefix: '',
    encoding: 'image/png',
    encodingQuality: 0.95,
  },
};
