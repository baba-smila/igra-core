import { ProjectionMappingOptions } from '@igrajs/core/pMapping/index.js';
import { SketchSettingsBase } from '@igrajs/base/types/index.js';
import { d } from '@igrajs/base/defaults.js';
import { SketchCanvasSettings } from './SketchCanvasSettings.js';
import { SketchResources } from './misc.js';

export type SketchSettings = SketchSettingsBase & {
  canvas?: SketchCanvasSettings;
  resources?: SketchResources;
  pMapping?: ProjectionMappingOptions;
};

export const SketchSettings: SketchSettings = {
  name: null,
  nickname: '',
  pMapping: d(ProjectionMappingOptions),
  canvas: d(SketchCanvasSettings),
};
