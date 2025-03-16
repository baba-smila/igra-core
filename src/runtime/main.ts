import { mergeToOrigin } from '@core/merge.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/index.js';
import { SketchPane } from './sketch-pane/index.js';
import { PluginCtors, PluginsFromCtors } from '../internal/plugins/index.js';
import { defaults } from '@core/defaults.js';
import { documentReady } from '@core/dom.js';
import { banner } from '@core/internal/banner.js';
import { matchFromArray } from '@core/regex.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchContext } from './class/SketchContext.js';
import { SketchRuntime } from './class/SketchRuntime.js';
import { SYSTEM_ROOTS } from './const.js';
import { UI as UI } from './class/UI.js';
import { SketchLifeFunction } from './types/SketchLife.js';
import { SketchOptions } from './types/SketchOptions.js';
import { SketchLife } from './class/SketchLife.js';
import { SketchStore } from './class/SketchStore.js';
import _ from 'lodash';
// import { enableWebGLCanvas } from '@core/gl2d';

// TODO: Composition layering - create a layering system for sketches - with an option to import and export igra runtimes as layers
// PROJECT: Scenes - ability to create multiple scenes depending on the sketch time/frame - with an option to import and export igra runtimes as scenes
// PROJECT: Effects - create global effects for sketches - provided in options
// PROJECT: Video audio export - using canvas and audio resources
// TODO: 3rd party library integration

export async function sketch<
  TSettings extends SketchSettings<
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  >, // Settings object
  TResources extends ResourceCtors = any,
  TPlugins extends PluginCtors = any, // Plugins object - settings and apis will be inferred from this
>(
  settings: TSettings, // Settings object
  lifeFunc: SketchLifeFunction<TSettings, TPlugins, TResources>, // Life cycle functions
  options?: SketchOptions<TSettings, TPlugins, TResources>,
): Promise<SketchContext<TSettings, TPlugins, TResources>> {
  await banner(true);

  // Validate variables
  if (!settings) throw new Error('The settings object is required.');
  if (!settings.name)
    throw new Error(
      'The name property is required in the settings object (unique to each sketch).',
    );
  if (!lifeFunc) throw new Error('A life function is required.');

  // Apply defaults
  options = options ?? {};
  defaults(options, SketchOptions);
  defaults(settings, SketchSettings);

  const context = new SketchContext(settings, options, lifeFunc);

  const { life, runtime, ui, store } = context;

  // Assign both to the global variable for dev tools access
  const IGRA = (window['IGRA'] = context);

  //#region Did state break
  function didStateBreak(change: SketchSettingsChange<TSettings>) {
    const breaking = options.breaking ?? [];
    const predicate = matchFromArray(change.path, 'end');

    for (const root of SYSTEM_ROOTS) {
      if (change.affected(root as any)) return true;
    }

    return breaking.some(predicate);
  }
  //#endregion

  //#region Initialize/Reinitialize
  // Run the system - run at the beginning and whenever the state breaks (settings change defined by 'breaking' option)
  async function run(
    createExtensions: boolean = true,
    change: SketchSettingsChange<TSettings> = new SketchSettingsChange(),
  ) {
    // Create resources and plugins if necessary
    if (createExtensions) await runtime.createAllExtensionInstances(change);

    // Run or rerun the canvas-sketch
    await runtime.run(change);

    // Initialize or reinitialize the runtime
    ui.update();

    // Hide the loader
    ui.loader('hide');
  }
  //#endregion

  //#region Validate store
  // If the user provides the same settings object in code, we should keep the session settings
  // As to preserve the changes made by the user in the session
  // If the user provides a new settings object in code, we should start afresh
  function validateStoredSettings() {
    // Original settings - the settings provided by the user in their code
    const originalSettings = store.originalSettings;
    // Check if there are any stored original settings and if they are loyal to the provided settings
    const loyal = !!originalSettings && _.isEqual(settings, originalSettings);

    if (loyal) {
      // If the settings are loyal, we should merge the session settings with the provided settings
      mergeToOrigin(settings, store.settings);
      // And store the merged settings
      store.settings = settings;
    } else {
      // If the settings are not loyal, we should store the provided settings as the original settings
      store.originalSettings = settings;
      // And store the provided settings as the session settings
      store.settings = settings;
    }
  }
  //#endregion

  // Initialize the runtime - first thing
  await runtime.init();

  // Wait for the document to be ready
  await documentReady();

  // Set the title according to the sketch name
  document.title = `${settings.name}`;

  // First run
  await run();

  // ----------------------
  // After the first initialization, the settings object will be fully populated
  // The right time to run everything else
  // ----------------------

  // Validate the stored settings
  // The user might have changed the settings object in code - therefore needing to get rid of the stored one
  validateStoredSettings();

  // Initialize the sketch pane
  runtime.initPane();

  //#region Runtime events
  // User triggered an update using the update() function
  // Meaning, he has changed the settings object in code and wants a reinitialization
  runtime.onUpdateTriggered.subscribe((path) => {
    store.settings = settings;
    run(true, new SketchSettingsChange(path));
  });

  // Subscribe to the pane's sketch change
  // Sketch changes include specific fields in the sketch's object - but not the settings
  runtime.pane.onSketchChanged.subscribe((sketch) => {
    // Update the sketch in the store
    store.sketch = sketch;
  });

  // Subscribe to the pane's settings change event
  // This event is triggered when the settings change in the pane
  runtime.pane.onSettingsChanged.subscribe((change) => {
    // Update the settings in the store
    store.settings = settings;
    // Reinitialize the system if the state broke
    if (didStateBreak(change)) run(true, change);
  });

  // Subscribe to the pane's settings reset callback
  // Meaning the user has clicked the reset button in the pane
  runtime.pane.onResetClicked.subscribe(() => {
    // Reset the settings to the original settings
    mergeToOrigin(settings, store.originalSettings);
  });

  // Initialize the pane
  await runtime.pane.init();

  // Show the pane
  runtime.pane.show();

  // Subscribe to the projection system changes
  runtime.projection?.onChanged.subscribe(() => {
    store.settings = settings;
    run(false);
  });
  //#endregion

  console.log('Context & runtime (accessible via the IGRA global variable):');
  console.dir(IGRA);

  return context;
}
