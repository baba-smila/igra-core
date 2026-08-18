import { Shapes } from '@igrajs/core/art/shape.js';
import { CompositeOperation } from '@igrajs/core/art/composition.js';
import '@igrajs/core/extensions/index.js';
import { SketchSettingsPaths } from '@igrajs/core/types/index.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';
import { LerpEasing } from '@igrajs/core/math/lerp.js';
import { toObject } from '@igrajs/core/array.js';

export const globalPaths: SketchPaths = {
  bindings: {
    ...SketchSettingsPaths.bindings,
    '*shape': {
      options: toObject(Shapes),
    },
    '*opacity': {
      min: 0,
      max: 1,
      step: 0.01,
    },
    '*vertex': {
      options: toObject(['normal', 'curved']),
    },
    '*composition': {
      timing: {
        options: toObject(['before', 'after']),
      },
      operation: {
        options: toObject(CompositeOperation),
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
        options: toObject(LerpEasing),
      },
    },
  },
};
