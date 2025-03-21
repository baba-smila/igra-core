import { SketchSettings } from '@core/types/sketch/index.js';
import {
  PluginCtors,
  PluginsFromCtors,
} from '../internal/types/plugins/index.js';
import { defaults } from '@core/defaults.js';
import { documentReady } from '@core/dom.js';
import { banner } from '@core/internal/banner.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchContext } from './class/SketchContext.js';
import { SketchLifeFunction } from './types/SketchLife.js';
import { SketchOptions } from './types/SketchOptions.js';
import logger from '../internal/logger.js';
// import { enableWebGLCanvas } from '@core/gl2d';

// TODO: Composition layering - create a layering system for sketches - with an option to import and export igra runtimes as layers
// PROJECT: Scenes - ability to create multiple scenes depending on the sketch time/frame - with an option to import and export igra runtimes as scenes
// PROJECT: Effects - create global effects for sketches - provided in options
// PROJECT: Video audio export - using canvas and audio resources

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
) {
  try {
    // await banner(true);
  } catch {}

  // Validate variables
  if (!settings) throw new Error('The settings object is required.');
  if (!lifeFunc) throw new Error('A life function is required.');

  // Apply defaults
  options = options ?? {};
  defaults(options, SketchOptions);
  defaults(settings, SketchSettings);

  const context = new SketchContext(settings, options, lifeFunc);

  const { life, runtime, store } = context;

  // Assign both to the global variable for dev tools access
  const IGRA = (window['IGRA'] = context);

  async function execute() {
    // Wait for the document to be ready
    await documentReady();

    // Set the title according to the sketch name
    document.title = `${settings.name}`;

    // Initialize the runtime
    await runtime.init();

    // Show the pane
    runtime.pane.show();

    // First run
    await runtime.run();

    logger.log('Sketch context (accessible via the IGRA global variable):');
    console.dir(IGRA);
  }

  if (options.boot) window['BOOT'] = execute;

  return life;
}
