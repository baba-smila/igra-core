import { SketchPaneBindings } from '@igrajs/core/sketchpane/SketchPane.options.js';
import { AnyPath } from '../utils.js';
import { merge } from '@igrajs/core/merge.js';
import { getArray, isNullOrUndefined } from '@igrajs/core/misc.js';
import '@igrajs/core/extensions/index.js';

export class SketchPaths<T extends object = any> {
  constructor(paths?: SketchPaths<T>, root?: string) {
    if (paths) {
      Object.assign(this, paths);

      this.breaking = getArray(this.breaking);

      if (root) this.prependRoot(root);

      this.prepare();
    }
  }

  private prependRoot?(root: string) {
    if (this.bindings) {
      for (const key in this.bindings) {
        this.bindings[`${root}.${key}`] = this.bindings[key];
        delete this.bindings[key];
      }
    }

    if (this.ignore)
      this.ignore = this.ignore.map<string>((path) => `${root}.${path}`);

    if (this.breaking) {
      this.breaking = getArray(this.breaking).map<string>((path: string) => {
        let negated = path.startsWith('!');
        return `${negated ? '!' : ''}${root}.${negated ? path.slice(1) : path}`;
      });
    }

    return this;
  }

  add?(...sources: SketchPaths<T>[]) {
    for (const source of sources) {
      if (!source) continue;
      if (source === this) continue;

      if (source.bindings)
        this.bindings = merge(this.bindings ?? {}, source.bindings);

      if (source.ignore)
        this.ignore = [...(this.ignore ?? []), ...source.ignore];

      if (source.breaking)
        this.breaking = [
          ...getArray(this.breaking ?? []),
          ...getArray(source.breaking),
        ];
    }

    this.prepare();

    return this;
  }

  isPathBreaking?(path: AnyPath<T>) {
    if (isNullOrUndefined(this.breaking)) return false;

    const breaking = this.breaking as string[];

    if (breaking.someMatch(`!${path}`)) return false;

    return breaking.someMatch(path);
  }

  isPathIgnored?(path: AnyPath<T>) {
    const ignore = this.ignore;

    // Nothing is ignored by default
    if (isNullOrUndefined(ignore)) return false;

    return ignore.someMatch(path);
  }

  private prepare?() {
    this.breaking = getArray(this.breaking)?.distinct();
    this.ignore = this.ignore?.distinct();
  }

  /** The bindings for the sketch.
   *
   * Options for the controls in the sketch pane.
   *
   * Can either full paths or nested path objects.
   */
  bindings?: SketchPaneBindings<T>;

  /* Paths that are ignored and will not be shown in the sketch pane.
   *
   * These can be patterns as well. */
  ignore?: AnyPath<T>[];

  /**
   * Paths that would break the state and cause a rerun.
   *
   * These can be patterns as well.
   *
   * Undefined or null mean that nothing breaks the state.
   *
   * True or '*' means that everything breaks the state.
   *
   * Can be an array of paths/patterns of just a single path/pattern.
   *
   * Providing paths means that only these paths break the state and cause a rerun.
   */
  breaking?: AnyPath<T> | AnyPath<T>[];
}
