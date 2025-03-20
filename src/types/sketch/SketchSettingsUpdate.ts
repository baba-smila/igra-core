import { SketchSettings } from './SketchSettings.js';
import { SketchSettingsChange } from './SketchSettingsChange.js';

export type SketchSettingsUpdate<
  TSettings extends SketchSettings = SketchSettings,
> = {
  id: string;
  settings: TSettings;
  isSketch: boolean;
  paneId?: number;
  change?: SketchSettingsChange<TSettings>;
};
