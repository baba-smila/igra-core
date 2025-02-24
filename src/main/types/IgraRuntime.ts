import { ProjectionMapping } from '@core/main/pMapping/ProjectionMapping.js';
import { SketchPane } from '@core/main/sketchpane/SketchPane.js';
import { SketchSettings } from '@core/types/entities/SketchSettings.js';

export type IgraRuntime<TSettings extends SketchSettings = any> = {
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  pMapping?: ProjectionMapping;
};
