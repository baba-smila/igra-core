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
} from '../types/SketchLife.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import { SketchInitProps } from '../types/SketchProps.js';
import { Path } from '@core/types/utils.js';
import { SketchContext } from './SketchContext.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchRuntime } from './SketchRuntime.js';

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
  // Initialize the life class by calling the life function
  async init(runtime?: SketchRuntime) {
    runtime = runtime ?? this.context.runtime;

    const result = await this._func(this.prepareInitProps(runtime));

    this.initialized = true;

    if (typeof result == 'function') {
      // If the life function returns a function, it is the render function
      this.render = result;
    } else {
      // If the life function returns an object, it is the life object
      Object.assign(this, result);
    }
  }

  private prepareInitProps(runtime: SketchRuntime) {
    const { resources, plugins } = runtime;

    return {
      ...runtime.props,
      first: !this.initialized,
      resources: resources.instances as any,
      plugins: plugins.instances as any,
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
  //#endregion
}
