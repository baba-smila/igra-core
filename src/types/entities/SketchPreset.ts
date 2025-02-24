import { SketchSettings } from '@core/types/entities/SketchSettings.js';

export type SketchPreset<
  TSettings extends SketchSettings = SketchSettings,
> = {
  name: string; // Preset title
  sketch: string; // Sketch name
  settings: TSettings; // Settings
};

export type SketchPresets<TSettings extends SketchSettings> = {
  [name: string]: SketchPreset<TSettings>;
};

export type AllSketchPresets<
  TSettings extends SketchSettings = SketchSettings,
> = {
  [sketch: string]: SketchPresets<TSettings>;
};
