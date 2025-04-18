import { Shapes } from '@igrajs/core/art/shape.js';
import { CompositeOperation } from '@igrajs/core/art/composition.js';
import '@igrajs/core/extensions/index.js';
import { SketchSettingsPaths } from '@igrajs/core/types/index.js';
import { SketchPaths } from '../types/sketch/SketchPaths.js';
import { LerpEasing } from '../math/lerp.js';

export const globalPaths: SketchPaths = {
  bindings: {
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
    '*lerp': {
      time: {
        step: 0.01,
        min: 0,
        max: 1,
      },
      easing: {
        options: LerpEasing.toObject(),
      },
    },
  },
};
