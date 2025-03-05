import { Path } from '@core/types/utils.js';
import { SketchCanvasSettings } from './SketchCanvasSettings.js';
import { ProjectionMappingOptions } from '@core/main/projection/types.js';
import { d } from '@core/defaults.js';
import { InferPluginOptions, Plugins } from '@core/internal/plugins/index.js';
import { InferResourceOptions } from '@core/resources/types/ResourceOptions.js';
import { Resources } from '@core/resources/types/Resource.js';

type SketchResources<TResources extends Resources> = {
  [key in keyof TResources]?: InferResourceOptions<TResources[key]>;
};

type SketchPlugins<TPlugins extends Plugins> = {
  [key in keyof TPlugins]?: InferPluginOptions<TPlugins[key]>;
};

export type SketchSettings<
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = {
  name: string; // Sketch name
  canvas?: SketchCanvasSettings;
  projection?: ProjectionMappingOptions;
  plugins?: SketchPlugins<TPlugins>;
  resources?: SketchResources<TResources>;
};

export const SketchSettings: SketchSettings = {
  name: null,
  projection: d(ProjectionMappingOptions),
  canvas: d(SketchCanvasSettings),
};

export type SketchSettingsUpdate<
  TSettings extends SketchSettings = SketchSettings,
> = {
  id: string;
  settings: TSettings;
  isSketch: boolean;
  paneId?: number;
  change?: SketchSettingsChange<TSettings>;
};

export class SketchSettingsChange<
  TSettings extends SketchSettings = SketchSettings,
> {
  constructor(path: string = '', value: any = null) {
    this.root = path.split('.')[0] as any;
    this.path = path as any;
    this.value = value;
  }

  affects(...paths: Path<TSettings>[]) {
    if (!this.path) return true;

    return paths.some((path) => this.path.startsWith(path));
  }

  sameAs(change: SketchSettingsChange<TSettings>) {
    return this.path === change.path && this.value === change.value;
  }

  readonly root: keyof TSettings;
  readonly path: Path<TSettings>;
  readonly value: any;
}

export type SketchSettingsChangeCallback<TSettings extends SketchSettings> = (
  change: SketchSettingsChange<TSettings>,
) => void;
