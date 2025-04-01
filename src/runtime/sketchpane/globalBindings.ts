import { Shapes } from '@core/art/shape.js';
import { CompositeOperation } from '@core/art/composition.js';
import { SketchPaneBindings } from '@core/types/sketch/index.js';
import { objectFromStrings } from '@core/object.js';
import '@core/extensions/index.js';
import { SketchGeneralSettingsBindings } from '@core/types/sketch/SketchGeneralSettings.js';

export const globalBindings: SketchPaneBindings = {
  '^name': {
    disabled: true,
  },
  general: {
    inherit: true,
    ...SketchGeneralSettingsBindings,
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
    options: objectFromStrings('normal', 'curved'),
  },
  composition: {
    inherit: true,
    timing: {
      options: objectFromStrings('before', 'after'),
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
