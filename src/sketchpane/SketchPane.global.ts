import { Shapes } from '@igrajs/core/art/shape.js';
import { CompositeOperation } from '@igrajs/core/art/composition.js';
import '@igrajs/core/extensions/index.js';
import { SketchPaneBindings } from './SketchPane.options.js';
import { SketchSettingsPaths } from '@igrajs/core/types/index.js';

export const globalBindings: SketchPaneBindings = {
  ...SketchSettingsPaths.bindings,
  '*shape': {
    options: Shapes.toObject(),
  },
  '*opacity': {
    min: 0,
    max: 1,
    step: 0.01,
  },
  '*vertex': {
    options: ['normal', 'curved'].toObject(),
  },
  '*composition': {
    timing: {
      options: ['before', 'after'].toObject(),
    },
    operation: {
      options: CompositeOperation.toObject(),
    },
  },
  '*equations': {
    textarea: true,
  },
};

export const globalIgnore = ['p5'];
