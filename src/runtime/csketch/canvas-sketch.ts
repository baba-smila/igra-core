import SketchManager from './core/SketchManager.js';
import { CanvasSketchSettings, CreateSketch } from './types.js';

export async function runCanvasSketch(
  sketch?: CreateSketch,
  settings: CanvasSketchSettings = {} as CanvasSketchSettings,
) {
  const manager = new SketchManager();

  // Merge with incoming data
  settings = Object.assign({}, settings);

  // Apply settings and create a canvas
  manager.setup(settings);

  // Mount to DOM
  manager.mount();

  // load the sketch first
  return manager.loadAndRun(sketch);
}

export function getCanvasSketchProps(settings: CanvasSketchSettings = {} as CanvasSketchSettings) {
  const manager = new SketchManager();

  // Merge with incoming data
  settings = Object.assign({}, settings);

  // Apply settings and create a canvas
  manager.setup(settings);

  return manager.props;
}
