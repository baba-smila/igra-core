import { Shapes } from '@core/art/shape.js';
import { CompositeOperation } from '@core/art/composition.js';
import { SketchPaneBindings } from '@core/types/sketch/index.js';
import { keyObject } from '@core/object.js';
import '@core/extensions/index.js';

export const globalBindings: SketchPaneBindings = {
  '^name': {
    disabled: true,
  },
  canvas: {
    inherit: true,
    render: {
      inherit: true,
      context: {
        options: ['2d', 'webgl'].toObject(),
      },
    },
    dimensions: {
      inherit: true,
      orientation: {
        options: ['landscape', 'portrait'].toObject(),
      },
      units: {
        options: ['px', 'in', 'cm', 'mm', 'pt', 'pc'].toObject(),
      },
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
        max: 1000,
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
      encoding: {
        options: ['image/png', 'image/jpeg', 'image/webp'].toObject(),
      },
    },
  },
  shape: {
    options: Shapes.toObject(),
  },
  opacity: {
    min: 0,
    max: 1,
    step: 0.01,
  },
  vertex: {
    options: keyObject('normal', 'curved'),
  },
  composition: {
    inherit: true,
    timing: {
      options: keyObject('before', 'after'),
    },
    operation: {
      options: CompositeOperation.toObject(),
    },
  },
  'equations*': {
    inherit: true,
    textarea: true,
  },
};
