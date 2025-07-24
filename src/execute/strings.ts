import { PACKAGE } from '@igrajs/core/const.js';

export const STRINGS = {
  RELOADED: 'Reloaded.',

  WAITING_FOR_CHANGES: 'waiting for changes...',

  AN_ERROR_OCCURRED: 'an error occurred during execution:',

  ASSETS_NOT_FOUND: 'Assets dir not found.',

  MAIN_SKETCH: 'Main sketch: ',

  SKETCHES: 'Sketches: ',

  CONFIG_CHANGED: 'Config changed, reloading...',

  SKETCH_CHANGED: 'Sketch changed, reloading...',

  ASSETS_CHANGED: 'Assets changed, reloading...',

  RELOADING: 'Reloading...',

  CONFIGURED_MAIN_SKETCH_NOT_FOUND: (mainSketchId: string, firstSketch: string) =>
    `Configured main sketch '${mainSketchId}' not found, opting to first sketch '${firstSketch}' instead.`,

  CORE_NOT_FOUND: `${PACKAGE.name} not found - are you running inside an igra project?
If you are, make sure you have ${PACKAGE.name} installed.`,

  NOT_A_PROJECT: `This folder does not seem to be an igra project.
A package.json file was not found.
Make sure you are running inside the folder of an igra project.`,

  SRC_NOT_FOUND: `Folder 'src' was not found - are you running inside an igra project?`,

  NODE_MODULES_NOT_FOUND: `node_modules not found - are you running inside an igra project?`,

  SKETCHES_DIR_NOT_FOUND: (
    folder,
  ) => `Folder '${folder}' not found - are you running inside an igra project?
If you are, make sure there is a folder named ${folder} in your src folder.
Or use the 'igra.sketchesDir' option in your igra.config to specify the root folder.`,

  SKETCHES_NOT_FOUND: (
    folder,
  ) => `Folder '${folder}' does not contain any sketches - are you running inside an igra project?
If you are, make sure that the configured folder '${folder} contains sketches.
Or use the 'igra.sketchesDir' option in your igra.config to specify the root folder.
The convention for a sketch is having a folder with either an index/main script file in it, or a file with the same name as the folder.`,

  LOAD_CONFIG_FAILED: (path) => `Failed loading config from '${path}'`,
};
