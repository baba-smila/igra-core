import {
  SketchPaneBindings,
  SketchPaneOptions,
} from '@core/types/sketch/index.js';
import { Path } from './utils.js';
import { SketchContext } from './sketch/runtime/SketchContext.js';

export interface Extension<TOptions extends object = any> {
  loadBindings?(context?: SketchContext): Promise<void>;

  defaults: TOptions;
  bindings?: SketchPaneBindings<TOptions>;
  breaking?: (Path<TOptions> | string)[];
}
