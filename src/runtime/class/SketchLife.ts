import {
  PluginCtors,
  PluginsFromCtors,
} from '@igrajs/core/internal/types/plugins/Plugin.js';
import {
  Resource,
  ResourceCtors,
  ResourcesFromCtors,
} from '@igrajs/core/resources/types/Resource.js';
import { Ctor, SketchSettings } from '@igrajs/core/types/index.js';
import {
  SketchRender,
  SketchLifeFunction,
  SketchLifeCallbacks,
} from '../types/SketchLifeCallbacks.js';
import {
  documentReady,
  HtmlDocumentEvent,
  KeyboardKeys,
} from '@igrajs/core/dom.js';
import { CanvasSketchProps, SketchInitProps } from '../types/SketchProps.js';
import { Path, PathType } from '@igrajs/core/types/utils.js';
import { SketchContext } from './SketchContext.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchRuntime } from './SketchRuntime.js';
import canvasSketch from 'canvas-sketch';
import logger from '@igrajs/core/internal/logger.js';
import { InferResourceOptions } from '@igrajs/core/resources/types/ResourceOptions.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

export class SketchLife<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public context: SketchContext<TSettings, TPlugins, TResources>,
    private _func: SketchLifeFunction<TSettings, TPlugins, TResources>,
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

  async init(runtime?: SketchRuntime) {
    runtime = runtime ?? this.context.runtime;

    const props = this.prepareProps(runtime);
    const result = await this._func(props);

    this.initialized = true;

    this.applyFuncResult(result);
  }

  async execute(runtime?: SketchRuntime) {
    runtime = runtime ?? this.context.runtime;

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

  private applyFuncResult(
    renderFuncOrLifeObject:
      | SketchLifeCallbacks<TSettings, TPlugins, TResources>
      | SketchRender<TSettings, TPlugins, TResources, false>,
  ) {
    if (typeof renderFuncOrLifeObject == 'function') {
      // If the life function returns a function, it is the render function
      this.callbacks = { render: renderFuncOrLifeObject };
    } else {
      // If the life function returns an object, it is the life object
      this.callbacks = renderFuncOrLifeObject;
    }
  }

  // Initialize the life class by calling the life function
  async headlessInit(runtime?: SketchRuntime) {
    runtime = runtime ?? this.context.runtime;

    // Initialize the life class
    // This is a pseudo run of canvas-sketch
    // In order to get the life object while providing the user with the necessary props
    const manager = await canvasSketch(
      async (firstProps: CanvasSketchProps) => {
        runtime.firstProps(firstProps);

        const rContext = runtime.createOffscreenRenderContext();
        const props = this.prepareHeadlessProps(runtime, rContext);
        const result = await this._func(props);

        this.applyFuncResult(result);

        return () => {};
      },
      runtime.prepareCanvasSketchSettings(),
    );

    this.callbacks.clean?.();

    manager.unmount();
    manager.unload();
    manager.destroy();
  }

  private prepareProps(runtime: SketchRuntime) {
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
      update: (path?: Path<TSettings>) => runtime.onUpdateTriggered.next(path),
      // Set the value of a path in the settings object - saves you from using two functions if using setting directly
      set: <TPath extends Path<TSettings>>(
        path: TPath,
        value: PathType<TSettings, TPath>,
      ) => {},
      // Attach 3rd party libraries to the runtime
      attach: {
        three: (library?: any) => runtime.attachThree(library),
        pixi: (library?: any) => runtime.attachPixi(library),
        tone: (library?: any) => runtime.attachTone(library),
      },
      // Create dynamic resources
      create: <TResource extends Resource>(
        type: Ctor<TResource>,
        options: InferResourceOptions<TResource>,
      ) => runtime.createDynamicResource(type, options),
    } as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >;
  }

  private prepareHeadlessProps(
    runtime: SketchRuntime,
    rContext: RenderContext,
  ) {
    return {
      ...runtime.props,
      first: true,
      preload: async () => {},
      on: () => {},
      onKey: () => {},
      update: () => {},
      attach: {
        three: (library?: any) => runtime.attachThree(library, rContext),
        pixi: (library?: any) => runtime.attachPixi(library, rContext),
        tone: (library?: any) => runtime.attachTone(library, rContext),
      },
      create: async () => {},
      settings: this.settings,
      context: rContext,
      ...rContext,
    } as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >;
  }
  //#endregion
}
