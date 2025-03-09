import {
  SketchPaneBindings
} from '@core/types/sketch/index.js';
import { AnyPath } from './utils.js';
import { SketchContext } from '../runtime/class/SketchContext.js';

export interface Extension<TOptions extends object = any> {
  loadBindings?(context?: SketchContext): Promise<void>;

  defaults: TOptions;
  bindings?: SketchPaneBindings<TOptions>;
  breaking?: AnyPath<TOptions>[];
}
