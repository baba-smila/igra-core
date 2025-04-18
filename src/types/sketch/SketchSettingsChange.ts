import { AnyPath, Path } from '@igrajs/core/types/utils.js';
import { SketchSettings } from './SketchSettings.js';
import { matchFromArray, MatchPredicate } from '@igrajs/core/regex.js';

export class SketchSettingsChange<T extends object> {
  constructor(path: string = '', value: any = null) {
    this.path = path as any;
    this.value = value;

    this._predicate = matchFromArray(path, 'exact');
  }

  affects(...paths: AnyPath<T>[]) {
    if (!this.path) return true;

    return paths.some(this._predicate);
  }

  private _predicate: MatchPredicate;
  match(...paths: AnyPath<T>[]) {
    return paths.find(this._predicate);
  }

  equals(change: SketchSettingsChange<T>) {
    return this.path === change.path && this.value === change.value;
  }

  path: Path<T>;
  value: any;
}

export type SketchSettingsChangeCallback<TSettings extends SketchSettings> = (
  change: SketchSettingsChange<TSettings>,
) => void;
