import { Shapes } from '@core/art/shape.js';
import { CompositeOperation } from '@core/art/composition.js';
import '@core/extensions/index.js';
import { SketchPaneBindings } from './SketchPane.options.js';
import { SketchSettingsPaths } from '@core/types/index.js';

export const globalBindings: SketchPaneBindings = {
  ...SketchSettingsPaths.bindings,
  shape: {
    options: Shapes.toObject(),
  },
  opacity: {
    min: 0,
    max: 1,
    step: 0.01,
  },
  vertex: {
    options: ['normal', 'curved'].toObject(),
  },
  composition: {
    inherit: true,
    timing: {
      options: ['before', 'after'].toObject(),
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

export const globalIgnore = ['p5'];
