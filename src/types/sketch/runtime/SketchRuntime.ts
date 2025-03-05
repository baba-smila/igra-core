import { ProjectionMapping } from '@core/main/projection/ProjectionMapping.js';
import { SketchPane } from '@core/main/sketchpane/SketchPane.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';

export type SketchRuntime<TSettings extends SketchSettings = any> = {
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  projection?: ProjectionMapping;
};
