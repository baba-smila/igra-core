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
   * Paths that would break the state and cause a rerun.
   * These can be patterns as well.
   * If it's null or undefined, everything is considered breaking except what is defined in live.
   * If it's an empty array, nothing is considered breaking and everything is considered live.
   */
  breaking?: AnyPath<T>[];

  /**
   * Paths that are live and will not break the state and cause a rerun.
   * These can be patterns as well.
   * If it's null or undefined, everything is considered live except what is defined in breaking.
   * If it's an empty array, nothing is considered live and everything is considered breaking.
   */
  live?: AnyPath<T>[];
};
