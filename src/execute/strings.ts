import { PACKAGE } from '@igrajs/core/const.js';
import chalk from 'chalk';

const name = 'igra';

export const STRINGS = {
  RELOADING: `${chalk.green('⟳ Reloading.')}`,

  BUILDING_PROJECT: 'Building project...',

  WAITING_FOR_CHANGES: 'Waiting for changes...',

  AN_ERROR_OCCURED: 'An error occured during execution:',

  ASSETS_NOT_FOUND: 'Assets dir not found.',

  MAIN_SKETCH: 'Main sketch',

  SKETCHES: 'Sketches',

  CONFIGURED_MAIN_SKETCH_NOT_FOUND: (mainSketchId: string, firstSketch: string) =>
    `Configured main sketch '${mainSketchId}' not found, opting to first sketch '${firstSketch}' instead.`,

  CORE_NOT_FOUND: `${PACKAGE.name} not found - are you running inside an ${name} project?
If you are, make sure you have ${PACKAGE.name} installed.`,

  NOT_A_PROJECT: `This folder does not seem to be an ${name} project.
A package.json file was not found.
Make sure you are running inside the folder of an ${name} project.`,

  SRC_NOT_FOUND: `Folder 'src' was not found - are you running inside an ${name} project?`,

  NODE_MODULES_NOT_FOUND: `node_modules not found - are you running inside an ${name} project?`,

  SKETCHES_DIR_NOT_FOUND: (
    folder,
  ) => `Folder '${folder}' not found - are you running inside an ${name} project?
If you are, make sure there is a folder named ${folder} in your src folder.
Or use the 'sketchesDir' option in your config file to specify the root folder.`,

  SKETCHES_NOT_FOUND: (
    folder,
  ) => `Folder '${folder}' does not contain any sketches - are you running inside an ${name} project?
If you are, make sure that the configured folder '${folder} contains sketches.
Or use the 'sketchesDir' option in your config file to specify the root folder.
The convention for a sketch is either a direct [sketch-name].ts/js file in the sketches folder, or a folder with an index/main script file in it, or a file with the same name as the folder.`,

  LOAD_CONFIG_FAILED: (path) => `Failed loading config from '${path}'`,
};
