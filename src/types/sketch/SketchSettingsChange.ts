import { Path } from '@core/types/utils.js';
import { SketchSettings } from './SketchSettings.js';

export class SketchSettingsChange<
  TSettings extends SketchSettings = SketchSettings,
> {
  constructor(path: string = '', value: any = null) {
    this.root = path?.split('.')[0] as any;
    this.path = path as any;
    this.value = value;
  }

  affected(...paths: string[]) {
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
