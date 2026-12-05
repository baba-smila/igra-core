import { PluginCtors, PluginsFromCtors } from '@igrajs/core/internal/types/plugins/Plugin.js';
import {
  Resource,
  ResourceCtors,
  ResourcesFromCtors,
} from '@igrajs/core/resources/types/Resource.js';
import { Ctor, SketchSettings } from '@igrajs/core/types/index.js';
import { SketchRender, SketchArg, SketchLifeCallbacks } from '../types/SketchLifeCallbacks.js';
import { documentReady, HtmlDocumentEvent, KeyboardKeys } from '@igrajs/core/dom.js';
import { SketchInitProps } from '../types/SketchProps.js';
import { Path, PathType } from '@igrajs/core/types/utils.js';
import { SketchContext } from './SketchContext.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchRuntime } from './SketchRuntime.js';
import { getCanvasSketchProps } from '../csketch/index.js';
import logger from '@igrajs/core/internal/logger.js';
import { InferResourceOptions } from '@igrajs/core/resources/types/ResourceOptions.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { CanvasSketchSettings } from '../csketch/index.js';
import _ from 'lodash';

export class SketchLife<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public context: SketchContext<TSettings, TPlugins, TResources>,
    private sketchArg: SketchArg<TSettings, TPlugins, TResources>,
  ) {
    this.settings = context.settings;
    this.options = context.options;
  }

  //#region Fields
  settings: TSettings;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  callbacks: SketchLifeCallbacks<TSettings, TPlugins, TResources>;
  //#endregion

  //#region Init life object

  initialized = false;

  async init() {
    await this.determineSketchArg();
    this.initialized = true;
  }

  async execute() {
    const { runtime } = this.context;

    // Wait for the document to be ready
    await documentReady();

    // Initialize the runtime
    await runtime.init();

    // First run
    await runtime.start();

    // Assign both to the global variable for dev tools access
    window['IGRA'] = this.context;

    logger.log('Sketch context (accessible via the IGRA variable):');
    console.dir(this.context);
  }

  async updateSketchArg(sketchArg: SketchArg<TSettings, TPlugins, TResources>) {
    this.sketchArg = sketchArg;
    await this.determineSketchArg();
  }

  private async determineSketchArg() {
    const props = this.prepareProps();
    const result = await this.sketchArg(props);

    if (typeof result == 'function') {
      // If the life function returns a function, it is the render function
      this.callbacks = { render: result };
    } else {
      // If the life function returns an object, it is the life object
      this.callbacks = result;
    }
  }

  // Initialize the life class by calling the life function
  getFirstProps(csSettings: CanvasSketchSettings) {
    // TODO: Get rid of all the cross settings types
    return getCanvasSketchProps(csSettings);
  }

  private prepareProps() {
    const { runtime } = this.context;
    // TODO: Finish up set, update, on and onKey methods which are related to each other
    // TODO: Add hotkeys support to onKey
    return {
      ...runtime.props,
      // Is first initialization
      first: !this.initialized,
      // Preload resources
      preload: (...urls: string[]) => runtime.preload(...urls),
      // Subscribe DOM events
      on: (event: HtmlDocumentEvent, callback: (e: any) => void) =>
        runtime.subscribeDocEvent(event, callback),
      // Subscribe to a key event
      onKey: (key: KeyboardKeys, callback: (e: KeyboardEvent) => void) => {
        runtime.subscribeDocEvent<KeyboardEvent>('keydown', (e) => {
          if (e.key === key) callback(e);
        });
      },
      // Call for an update after a change has been made to the settings object directly
      update: (path?: Path<TSettings>) => runtime.events.emit('updateTriggered', path),
      // Set the value of a path in the settings object - saves you from using two functions if using setting directly
      set: <TPath extends Path<TSettings>>(_path: TPath, _value: PathType<TSettings, TPath>) => {
        _.set(this.settings, _path, _value);
        runtime.events.emit('updateTriggered', _path);
      },
      // Attach 3rd party libraries to the runtime
      attach: {
        three: (library?: any) => runtime.attachThree(library),
        // pixi: (library?: any) => runtime.attachPixi(library),
        tone: (library?: any) => runtime.attachTone(library),
      },
      // Create dynamic resources
      create: <TResource extends Resource>(
        type: Ctor<TResource>,
        options: InferResourceOptions<TResource>,
      ) => runtime.createDynamicResource(type, options),
    } as unknown as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >;
  }
  //#endregion
}
