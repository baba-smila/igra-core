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

    const parts = String(path).split('.');
    const ancestors = parts.map((_, index) => parts.slice(0, index + 1).join('.'));
    const matchDepth = (pattern: string) =>
      ancestors.findLastIndex((ancestor) => matchFromArray(ancestor)(pattern));
    const boundary = Math.max(-1, ...this._inheritanceBoundaries.map(matchDepth));
    const matches = this._flatBindingEntries
      .map(([pattern, params]) => ({ pattern, params, depth: matchDepth(pattern) }))
      .filter(({ depth }) => depth >= 0 && depth >= boundary)
      .sort((a, b) => {
        const exact = Number(!a.pattern.includes('*')) - Number(!b.pattern.includes('*'));
        return (
          a.depth - b.depth ||
          exact ||
          a.pattern.replace(/\*/g, '').length - b.pattern.replace(/\*/g, '').length
        );
      });
    if (!matches.length) return null;

    return Object.assign({}, ...matches.map(({ params }) => params));
  }

  private prepare?() {
    this.breaking = this.breaking && distinct(getArray(this.breaking));
    this.ignore = this.ignore && distinct(this.ignore);
    this.flattenBindings();
  }

  // Reserved Tweakpane properties that should not be flattened
  private _flatBindingEntries?: [string, BindingParams][] = [];
  private _inheritanceBoundaries?: string[] = [];
  private static _bindingParamProps = [
    'min',
    'max',
    'step',
    'keyScale',
    'pointerScale',
    'inverted',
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
    this._inheritanceBoundaries = [];
    if (!this.bindings) return;

    const flatBindings: Record<string, BindingParams> = {};

    // Recursively flatten the bindings
    const flatten = (obj: SketchPaneObjectBindings, path = '') => {
      const ownParams = path
        ? Object.fromEntries(
            Object.entries(obj).filter(([key, value]) => isBindingParam(key, value)),
          )
        : {};
      if (path && obj.preventInherit) this._inheritanceBoundaries.push(path);
      if (path && Object.keys(ownParams).length) flatBindings[path] = ownParams;

      for (const [key, value] of Object.entries(obj)) {
        // Axis parameters also describe a scalar binding when the parent is a folder.
        const axis = ['x', 'y', 'z', 'w'].includes(key);
        if (
          (!path || !isBindingParam(key, value) || axis) &&
          key !== 'preventInherit' &&
          isBindingObject(value)
        )
          flatten(value, `${path}${path ? '.' : ''}${key}`);
      }
    };

    flatten(this.bindings);

    this._flatBindingEntries = Object.entries(flatBindings);

    function isBindingParam(prop: string, value: unknown) {
      if (!SketchPaths._bindingParamProps.includes(prop)) return false;
      if (!isBindingObject(value)) return true;
      if (['options', 'x', 'y', 'z', 'w'].includes(prop)) return true;
      return prop === 'color' && Object.keys(value).every((key) => ['type', 'alpha'].includes(key));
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
