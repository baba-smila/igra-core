import { Projection } from '@core/runtime/projection/Projection.js';
import { SketchPane } from '@core/runtime/sketch-pane/SketchPane.js';
import { SketchOptions } from '@core/types/sketch/runtime/SketchOptions.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/SketchSettings.js';
import { SketchContext } from './SketchContext.js';
import {
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/plugins/Plugin.js';
import {
  ResourceCtors,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import {
  CanvasSketchProps,
  SketchInitProps,
} from '@core/types/sketch/runtime/SketchProps.js';
import {
  SketchLife,
  SketchLifeObject,
  SketchRender,
} from '@core/types/sketch/runtime/SketchLife.js';
import canvasSketch from 'canvas-sketch';
import $ from 'jquery';
import { Subject } from 'rxjs';
import { Path } from '@core/types/utils.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import { ThreeConstructor } from '@core/types/sketch/runtime/SketchLibs.js';
import { WebGLRenderer } from 'three';

export class SketchRuntime<
  TSettings extends SketchSettings = any,
  TResources extends ResourceCtors = any,
  TPlugins extends PluginCtors = any,
> {
  constructor(
    public context: SketchContext<TSettings, TPlugins, TResources>,
    public life: SketchLife<TSettings, TPlugins, TResources>,
  ) {
    this.settings = context.settings;
    this.options = context.options;
    this.projection = new Projection(this.settings.projection);
  }

  //#region Fields
  settings: TSettings;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  lifeObject: SketchLifeObject<TSettings, TPlugins, TResources>;
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  projection?: Projection;
  //#endregion

  //#region Events
  onUpdate: Subject<Path<TSettings>> = new Subject();
  //#endregion

  //#region Init
  init(change: SketchSettingsChange<TSettings>) {
    // If the mapping settings have changed, refresh the mapping
    if (change.affected('mapping' as any)) this.projection.refresh();
  }
  //#endregion

  //#region Init life object
  private _firstInit = true;
  // Initialize the life object by calling the life function
  async initLifeObject() {
    this.unsubscribeDocEvents();

    const { props, resources, plugins } = this.context;

    const result = await this.life({
      ...props,
      first: this._firstInit,
      resources: resources.instances as any,
      plugins: plugins.apis as any,
      preload: (...urls: string[]) => this.preload(...urls),
      on: (event: HtmlDocumentEvent, callback: (e: any) => void) =>
        this.subscribeDocEvent(event, callback),
      onKey: (key: KeyboardKeys, callback: (e: KeyboardEvent) => void) => {
        this.subscribeDocEvent<KeyboardEvent>('keydown', (e) => {
          if (e.key === key) callback(e);
        });
      },
      update: (path?: Path<TSettings>) => this.onUpdate.next(path),
      attachThree: this.createThreeInstance,
    } as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >);

    this._firstInit = false;

    if (typeof result == 'function') {
      // If the life function returns a function, it is the render function
      this.lifeObject = { render: result };
    } else {
      // If the life function returns an object, it is the life object
      this.lifeObject = result;
    }
  }
  //#endregion

  //#region Three.js
  private _threeInstance: WebGLRenderer;
  createThreeInstance = <TGLRenderer extends WebGLRenderer>(
    renderer: ThreeConstructor<TGLRenderer>,
  ): TGLRenderer => {
    const { props, dContext } = this.context;
    const instance = new renderer({ context: dContext.gl });

    instance.setSize(props.width, props.height);
    this._threeInstance = instance;

    return instance;
  };

  //#region Document events
  subscribeDocEvent<TEvent extends Event>(
    event: HtmlDocumentEvent,
    callback: (e: TEvent) => void,
  ) {
    $(document).on(`${event}.sketch`, (e) => {
      callback(e.originalEvent as TEvent);
    });
  }

  unsubscribeDocEvents() {
    $(document).off('.sketch');
  }
  //#endregion

  //#region Preloading
  private _preloaded = {};
  async preload(...urls: string[]) {
    for (const url of urls) {
      if (this._preloaded[url]) continue;

      await fetch(url);

      this._preloaded[url] = true;
    }
  }
  //#endregion

  //#region Canvas-sketch
  //#region Dispose previous sketch
  disposeCanvasSketch() {
    if (this.sketchManager) {
      this.sketchManager.unload();
      this.sketchManager.unmount();
      this.sketchManager.destroy();

      // Dispose of thee three.js renderer if it exists
      this._threeInstance?.dispose();

      this.lifeObject?.clean?.(this.context.props);
    }
  }
  //#endregion

  //#region Create render function
  createRenderFunction(): SketchRender<TSettings, TPlugins, TResources> {
    const { projection } = this.context.props;

    if (projection?.enable) {
      // Projection enabled render
      return ({ d2, width, height }) => {
        d2.clearRect(0, 0, width, height);

        if (projection?.multi) {
          // Multi display projection mapping
          // Call the render function with a multi display projection mapping callback
          this.lifeObject.render({
            ...this.context.props,
            multiMapping: (...displays) =>
              this.projection.render(this.context.dContext, ...displays),
          } as any);
        } else {
          // Single display projection mapping
          if (this.projection.anySurfaces)
            this.projection.render(this.context.dContext, (dContext) => {
              this.lifeObject.render({
                ...this.context.props,
                context: dContext,
              } as any);
            });
        }
      };
    } else {
      // Simple render
      return () => this.lifeObject.render(this.context.props);
    }
  }
  //#endregion

  async run() {
    // Clean up previous sketch
    this.disposeCanvasSketch();

    // Run canvas sketch and assign the sketch manager to the context
    this.sketchManager = await canvasSketch(
      async (firstProps: CanvasSketchProps) => {
        // const { p5: p, width, height } = firstProps;

        const drawingContext = this.context.createDrawingContext(firstProps);

        // Assign first canvas-sketch props + settings + drawing context
        Object.assign(this.context.props, {
          ...firstProps, // First canvas-sketch props
          settings: this.settings, // Settings object
          context: drawingContext, // Drawing context as the props context field
          ...drawingContext, // Deconstruct drawing context as well
        });

        // Initialize projection mapping
        this.projection.init(drawingContext);

        // Initialize the sketch life object
        // This is called here to allow the props object to be populated by canvas-sketch
        // The life function is called with the props object
        await this.initLifeObject();

        // Create render function
        // Either a simple render or a projection enabled render will be returned
        const render = this.createRenderFunction();

        return {
          resize: (csProps: CanvasSketchProps) => {
            // If the dimensions are the same, do nothing
            const { width, height } = csProps;
            const { props } = this.context;

            if (props.width === width && props.height === height) return;

            // Update the state object
            this.context.updateProps(csProps);

            // Call the resize function if provided
            if (this.lifeObject?.resize)
              this.lifeObject.resize(this.context.props);
          },
          render: (csProps: CanvasSketchProps) => {
            this.context.updateProps(csProps);

            this.pane?.fpsBegin();
            render(this.context.props);
            this.pane?.fpsEnd();
          },
        };
      },
      this.context.canvasSketchSettings,
    );
  }
  //#endregion
}
