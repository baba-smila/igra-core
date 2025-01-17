import { ProjectionMapping } from '../pMapping/ProjectionMapping.js';
import { SketchPane } from '../sketchpane/SketchPane.js';
import { SketchResources } from './misc.js';
import { SketchSettings } from './SketchSettings.js';

export type IgraRuntime<TSettings extends SketchSettings = any> = {
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  pMapping?: ProjectionMapping;
};
