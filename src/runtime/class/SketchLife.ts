import {
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/plugins/Plugin.js';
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
import { WebGLRenderer } from 'three';
import {
  IncludeLibDelegates,
  ThreeRendererCtor,
  THREE,
  ToneContextCtor,
  TONE,
} from '../types/SketchLibs.js';
import * as Tone from 'tone';
import { SketchContext } from './SketchContext.js';
import { SketchOptions } from '../types/SketchOptions.js';

export class SketchLife<
  TSettings extends SketchSettings,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public context: SketchContext<TSettings, TPlugins, TResources>,
    public lifeFunc: SketchLifeFunction<TSettings, TPlugins, TResources>,
  ) {
    this.settings = context.settings;
    this.options = context.options;
  }

  settings: TSettings;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  render: SketchRender<TSettings, TPlugins, TResources>; // Main rendering function
  resize?: SketchLifeEvent<TSettings, TPlugins, TResources>; // What happens on resize
  clean?: SketchLifeEvent<TSettings, TPlugins, TResources>; // Clean up function

  //   //#region Init life object
  //   private _firstInit = true;
  //   // Initialize the life object by calling the life function
  //   async init() {
  //     this.disposeThirdParties();
  //     this.unsubscribeDocEvents();

  //     const { props, resources, plugins } = this.context;

  //     const result = await this.life({
  //       ...props,
  //       first: this._firstInit,
  //       resources: resources.instances as any,
  //       plugins: plugins.instances as any,
  //       preload: (...urls: string[]) => this.preload(...urls),
  //       on: (event: HtmlDocumentEvent, callback: (e: any) => void) =>
  //         this.subscribeDocEvent(event, callback),
  //       onKey: (key: KeyboardKeys, callback: (e: KeyboardEvent) => void) => {
  //         this.subscribeDocEvent<KeyboardEvent>('keydown', (e) => {
  //           if (e.key === key) callback(e);
  //         });
  //       },
  //       update: (path?: Path<TSettings>) => this.onUpdateTriggered.next(path),
  //       include: this.include,
  //     } as SketchInitProps<
  //       TSettings,
  //       PluginsFromCtors<TPlugins>,
  //       ResourcesFromCtors<TResources>
  //     >);

  //     this._firstInit = false;

  //     if (typeof result == 'function') {
  //       // If the life function returns a function, it is the render function
  //       this.render = result;
  //     } else {
  //       // If the life function returns an object, it is the life object
  //       Object.assign(this, result);
  //     }
  //   }
  //   //#endregion
}
