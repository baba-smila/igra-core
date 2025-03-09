import { mergeToOrigin } from '@core/merge.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/index.js';
import { SketchPane } from './sketch-pane/index.js';
import { PluginCtors, PluginsFromCtors } from '../internal/plugins/index.js';
import { defaults } from '@core/defaults.js';
import { documentReady } from '@core/dom.js';
import { WebGLRenderer } from 'three';
import { SketchLife, SketchOptions } from '@core/types/sketch/runtime/index.js';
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
  life: SketchLife<TSettings, TPlugins, TResources>, // Life cycle functions
  options?: SketchOptions<TSettings, TPlugins, TResources>,
): Promise<SketchContext<TSettings, TPlugins, TResources>> {
  await banner(true);

  // Validate variables
  if (!settings) throw new Error('The settings object is required.');
  if (!settings.name)
    throw new Error(
      'The name property is required in the settings object (unique to each sketch).',
    );
  if (!life) throw new Error('A life function is required.');

  // Apply defaults
  options = options ?? {};
  defaults(options, SketchOptions);
  defaults(settings, SketchSettings);

  // Create the context
  const context = new SketchContext(settings, options);

  // Create the runtime
  const runtime = new SketchRuntime(context, life);

  // Create the UI class
  const ui = new UI(runtime);

  // Assign both to the global variable for dev tools access
  const IGRA = (window['IGRA'] = { context, runtime });

  // Create resource factories
  await context.createResourceFactories();

  // Create plugin instances
  await context.createPluginInstances();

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
  // Initialize the system - run at the beginning and whenever the state breaks (settings change defined by 'breaking' option)
  async function initialize(
    createNeccesities: boolean = true,
    change: SketchSettingsChange<TSettings> = new SketchSettingsChange(),
  ) {
    // Show the loader
    ui.loader('show');

    // Create resources and plugins if necessary
    if (createNeccesities) await context.createResourcesAndPlugins(change);

    // Run or rerun the canvas-sketch
    await runtime.run();

    // Initialize or reinitialize the runtime
    runtime.init(change);
    ui.init(change);

    // Hide the loader
    ui.loader('hide');
  }
  //#endregion

  // Wait for the document to be ready
  await documentReady();

  // Set the title according to the sketch name
  document.title = `${settings.name}`;

  // First initialization
  await initialize();

  // Validate the store
  // Should be done here to allow the various components to be initialized first
  // Allowing the settings object to be fully populated
  context.validateStore();

  //#region Sketch pane
  // Create the sketch pane
  runtime.pane = new SketchPane(context.paneOptions, context.store.sketch);

  // Subscribe to the pane's sketch change
  // Sketch changes include specific fields in the sketch's object
  // But not changes in the settings object
  runtime.pane.onSketchChanged.subscribe((sketch) => {
    // Update the sketch in the store
    context.store.sketch = sketch;
  });

  // Subscribe to the pane's settings reset
  runtime.pane.onReset.subscribe(() => {
    // Reset the settings to the original settings
    mergeToOrigin(settings, context.store.originalSettings);
  });

  // Subscribe to the pane's settings change event
  // This event is triggered when the settings change in the pane
  runtime.pane.onSettingsChanged.subscribe((change) => {
    // Update the settings in the store
    context.store.settings = settings;
    // Reinitialize the system if the state broke
    if (didStateBreak(change)) initialize(true, change);
  });

  // Initialize the pane
  // Initializing here to allow the settings object to be fully populated
  await runtime.pane.init();

  // Show the pane
  runtime.pane.show();
  //#endregion

  runtime.onUpdate.subscribe((path) => {
    context.store.settings = settings;
    initialize(true, new SketchSettingsChange(path));
  });

  //#region Projection related
  // Subscribe to the projection system changes
  runtime.projection.onChanged.subscribe(() => {
    context.store.settings = settings;
    initialize(false);
  });
  //#endregion

  console.log('Context & runtime (accessible via the IGRA global variable):');
  console.dir(IGRA);

  return context;
}
