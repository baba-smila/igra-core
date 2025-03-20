import {
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/types/plugins/Plugin.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { SketchSettings } from '@core/types/index.js';
import {
  SketchRender,
  SketchLifeEvent,
  SketchLifeFunction,
  SketchLifeType,
} from '../types/SketchLife.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import { CanvasSketchProps, SketchInitProps } from '../types/SketchProps.js';
import { Path } from '@core/types/utils.js';
import { SketchContext } from './SketchContext.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchRuntime } from './SketchRuntime.js';
import canvasSketch from 'canvas-sketch';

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
  render: SketchRender<TSettings, TPlugins, TResources>; // Main rendering function
  resize?: SketchLifeEvent<TSettings, TPlugins, TResources>; // What happens on resize
  clean?: SketchLifeEvent<TSettings, TPlugins, TResources>; // Clean up function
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

  private applyFuncResult(
    result:
      | SketchLifeType<TSettings, TPlugins, TResources>
      | SketchRender<TSettings, TPlugins, TResources, false>,
  ) {
    if (typeof result == 'function') {
      // If the life function returns a function, it is the render function
      this.render = result;
    } else {
      // If the life function returns an object, it is the life object
      Object.assign(this, result);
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
        // const { p5: p, width, height } = firstProps;

        const props = this.prepareHeadlessProps(runtime, firstProps);

        const result = await this._func(props);

        this.applyFuncResult(result);

        return () => {};
      },
      runtime.prepareCanvasSketchSettings(),
    );

    manager.unmount();
    manager.unload();
    manager.destroy();
  }

  private prepareProps(runtime: SketchRuntime) {
    return {
      ...runtime.props,
      first: !this.initialized,
      preload: (...urls: string[]) => runtime.preload(...urls),
      on: (event: HtmlDocumentEvent, callback: (e: any) => void) =>
        runtime.subscribeDocEvent(event, callback),
      onKey: (key: KeyboardKeys, callback: (e: KeyboardEvent) => void) => {
        runtime.subscribeDocEvent<KeyboardEvent>('keydown', (e) => {
          if (e.key === key) callback(e);
        });
      },
      update: (path?: Path<TSettings>) => runtime.onUpdateTriggered.next(path),
      include: runtime.attach,
    } as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >;
  }

  private prepareHeadlessProps(
    runtime: SketchRuntime,
    firstProps: CanvasSketchProps,
  ) {
    const rContext = runtime.createRenderContext(firstProps);

    return {
      ...runtime.props,
      first: true,
      preload: async () => {},
      on: () => {},
      onKey: () => {},
      update: () => {},
      include: () => {},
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
