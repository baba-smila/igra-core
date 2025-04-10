import { SketchPaneBindings } from '@core/sketchpane/SketchPane.options.js';
import { AnyPath } from '../utils.js';

export type SketchPathOptions<T extends object = any> = {
  /** The bindings for the extension.
   * Options for the controls in the sketch pane.
   * Can either full paths or nested path objects.
   */
  bindings?: SketchPaneBindings<T>;

  /* Paths that are ignored and will not be shown in the sketch pane.
   * These can be patterns as well. */
  ignore?: AnyPath<T>[];

  /**
   * Paths that are live and will not break the state and cause a rerun.
   * These can be patterns as well.
   * By default - everything is live and nothing breaks the state and causes a rerun.
   * Undefined or null means that everything is live and nothing breaks the state and causes a rerun - unless specified in breaking.
   * False means that no path is live and everything breaks the state and causes a rerun.
   * Providing paths means that only these paths are live and everything else breaks the state and causes a rerun.
   */
  live?: false | AnyPath<T> | AnyPath<T>[];

  /**
   * Paths that would break the state and cause a rerun.
   * These can be patterns as well.
   * Undefined or null mean that nothing breaks the state.
   * True means that everything breaks the state unless specified in live.
   * Providing paths means that only these paths break the state and cause a rerun.
   */
  breaking?: true | AnyPath<T> | AnyPath<T>[];
};
