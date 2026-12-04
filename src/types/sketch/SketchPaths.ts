import {
  SketchPaneBindings,
  SketchPaneObjectBindings,
} from '@igrajs/core/runtime/sketchpane/SketchPane.options.js';
import { AnyPath } from '../utils.js';
import { merge } from '@igrajs/core/merge.js';
import { getArray, isNullOrUndefined } from '@igrajs/core/misc.js';
import '@igrajs/core/extensions/index.js';
import _ from 'lodash';
import { BindingParams } from 'tweakpane';
import { filterMatch, matchFromArray, someMatch } from '@igrajs/core/regex.js';
import { distinct } from '@igrajs/core/array.js';

export class SketchPaths<T extends object = any> {
  constructor(paths?: SketchPaths<T>, root?: string) {
    if (paths) {
      Object.assign(this, _.cloneDeep(paths));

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

    if (this.ignore) this.ignore = this.ignore.map<string>((path) => `${root}.${path}`);

    if (this.breaking) {
      this.breaking = getArray(this.breaking).map<string>((path: string) => {
        let negated = path.startsWith('!');
        return `${negated ? '!' : ''}${root}.${negated ? path.slice(1) : path}`;
      });
    }

    return this;
  }

  merge?(...sources: SketchPaths<T>[]) {
    for (let source of sources) {
      if (!source) continue;
      if (source === this) continue;

      source = _.cloneDeep(source);

      if (source.bindings) this.bindings = merge(this.bindings ?? {}, source.bindings);

      if (source.ignore) this.ignore = [...(this.ignore ?? []), ...source.ignore];

      if (source.breaking)
        this.breaking = [...getArray(this.breaking ?? []), ...getArray(source.breaking)];
    }

    this.prepare();

    return this;
  }

  isPathBreaking?(path: AnyPath<T>) {
    if (isNullOrUndefined(this.breaking)) return false;

    const breaking = this.breaking as string[];

    const match = filterMatch(breaking, path);

    if (match.length) {
      if (match.some((p) => p.startsWith('!'))) return false;

      return true;
    }
  }

  isPathIgnored?(path: AnyPath<T>) {
    const ignore = this.ignore;

    // Nothing is ignored by default
    if (isNullOrUndefined(ignore)) return false;

    return someMatch(ignore, path);
  }

  getPathBindingParams?(path: AnyPath<T>) {
    if (!this.bindings) return null;

    const predicate = matchFromArray(path);

    const matches = this._flatBindingEntries.filter(predicate);
    if (!matches.length) return null;

    return Object.assign({}, ...matches.map(([, params]) => params));
  }

  private prepare?() {
    this.breaking = this.breaking && distinct(getArray(this.breaking));
    this.ignore = this.ignore && distinct(this.ignore);
    this.flattenBindings();
  }

  // Reserved Tweakpane properties that should not be flattened
  private _flatBindingEntries?: [string, BindingParams][] = [];
  private static _bindingParamProps = [
    'min',
    'max',
    'step',
    'options',
    'picker',
    'view',
    'format',
    'readonly',
    'hidden',
    'disabled',
    'label',
    'color',
    'expanded',
    'index',
    'multiline',
    'rows',
    'textarea',
    'interval',
    'bufferSize',
    'tag',
    'x',
    'y',
    'z',
    'w',
  ];

  private flattenBindings?() {
    this._flatBindingEntries = [];
    if (!this.bindings) return;

    const flatBindings: Record<string, BindingParams> = {};

    // Recursively flatten the bindings
    const flatten = (
      obj: SketchPaneObjectBindings,
      parentBindingParams?: BindingParams,
      path = '',
    ) => {
      const ownParams = Object.fromEntries(
        Object.entries(obj).filter(([key]) => isBindingParam(key)),
      );
      const params = {
        ...(obj.preventInherit ? {} : parentBindingParams),
        ...ownParams,
      };
      if (path && Object.keys(params).length) flatBindings[path] = params;

      for (const [key, value] of Object.entries(obj)) {
        // Axis parameters also describe a scalar binding when the parent is a folder.
        const axis = ['x', 'y', 'z', 'w'].includes(key);
        if ((!isBindingParam(key) || axis) && key !== 'preventInherit' && isBindingObject(value))
          flatten(value, params, `${path}${path ? '.' : ''}${key}`);
      }
    };

    flatten(this.bindings);

    this._flatBindingEntries = Object.entries(flatBindings).sort(([a], [b]) => {
      const exact = Number(!a.includes('*')) - Number(!b.includes('*'));
      return exact || a.replace(/\*/g, '').length - b.replace(/\*/g, '').length;
    });

    function isBindingParam(prop: string) {
      return SketchPaths._bindingParamProps.includes(prop);
    }

    function isBindingObject(value: unknown): value is SketchPaneObjectBindings {
      return _.isPlainObject(value);
    }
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
   * Paths that would break the state and cause a restart.
   *
   * These can be patterns as well.
   *
   * Undefined or null mean that nothing breaks the state.
   *
   * True or '*' means that everything breaks the state.
   *
   * Can be an array of paths/patterns of just a single path/pattern.
   *
   * Providing paths means that only these paths break the state and cause a restart.
   */
  breaking?: AnyPath<T> | AnyPath<T>[];
}
