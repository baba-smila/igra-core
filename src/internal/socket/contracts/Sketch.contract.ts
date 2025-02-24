import {
  Sketch,
  Sketches,
  SketchPreset,
  SketchPresets,
  SketchSettings,
  SketchSettingsUpdate,
} from '@core/types/entities/index.js';

// CONSIDER: Separation to actions and events (emit, subscribe)
export type SketchGatewayEvents<TSettings extends SketchSettings = any> = {
  sketch: Sketch<TSettings>;
  updateSketch: void;
  sketches: Sketches<TSettings>;
  remote: boolean | Sketch<TSettings>;
  fps: number;
  execute: string;
  update: SketchSettingsUpdate<TSettings>;
  presets: SketchPresets<TSettings>;
  savePreset: SketchPreset<TSettings>;
  deletePreset: string;
};

export type SketchNamespaces = 'sketch' | 'remote';
export const SketchNamespaces: SketchNamespaces[] = ['sketch', 'remote'];
