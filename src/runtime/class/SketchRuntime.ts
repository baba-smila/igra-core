import { Projection } from '@core/runtime/projection/Projection.js';
import { SketchPane } from '@core/runtime/sketch-pane/SketchPane.js';
import { SketchOptions } from '../types/SketchOptions.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/SketchSettings.js';
import { SketchContext } from './SketchContext.js';
import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/plugins/Plugin.js';
import {
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import {
  CanvasSketchProps,
  SketchInitProps,
  SketchProps,
} from '../types/SketchProps.js';
import { SketchLifeFunction, SketchRender } from '../types/SketchLife.js';
import canvasSketch from 'canvas-sketch';
import $ from 'jquery';
import { Subject } from 'rxjs';
import { Path } from '@core/types/utils.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import { WebGLRenderer } from 'three';
import {
  IncludeLibDelegates,
  THREE,
  ThreeRendererCtor,
  TONE,
  ToneContextCtor,
} from '../types/SketchLibs.js';
import * as Tone from 'tone';
import { SketchLife } from './SketchLife.js';
import { Sketch } from '@core/types/sketch/Sketch.js';
import { DrawingContext } from '@core/types/DrawingContext.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import p5 from 'p5';
import { mergeToOrigin } from '@core/merge.js';
import { defaultTrue, arrayOrObject } from '@core/misc.js';
import { mapObject } from '@core/object.js';
import { ResourceOptions } from '@core/resources/types/ResourceOptions.js';
import { Ctor } from '@core/types/Ctor.js';
import {
  Extension,
  ExtensionInstance,
  ExtensionOptions,
  Extensions,
} from '@core/types/Extension.js';
import { SketchPaneBindings, SketchPaneOptions } from '@core/types/index.js';
import { IgraDefaults } from '../defaults.js';
import { defaults } from '@core/defaults.js';
import { PluginOptions } from '@core/internal/plugins/PluginOptions.js';
// import { SketchLife } from './SketchLife.js';

export class SketchRuntime<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public context: SketchContext<TSettings, TPlugins, TResources>,
    public sketch: Sketch<TSettings>,
    public lifeFunc: SketchLifeFunction<TSettings, TPlugins, TResources>,
  ) {
    this.settings = context.settings;
    this.options = context.options;
  }

  //#region Fields
  settings: TSettings;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  > = {} as any;
  lifeObject: SketchLife<TSettings, TPlugins, TResources>;
  dContext: DrawingContext;
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  projection?: Projection;
  //#endregion

  //#region Events
  onUpdateTriggered: Subject<Path<TSettings>> = new Subject();
  //#endregion

  //#region Init
  async init() {
    // Create resource factories
    await this.createResourceFactories();

    // Create plugin instances
    await this.createPluginFactories();

    this.projection = new Projection(this.settings.projection);
    this.lifeObject = new SketchLife(this.context, this.lifeFunc);
  }

  initPane() {
    this.pane = new SketchPane(
      this.preparePaneOptions(),
      this.sketch,
      this.settings,
    );
  }
  //#endregion

  //#region Init life object
  private _firstInit = true;
  // Initialize the life object by calling the life function
  async initLife() {
    this.unsubscribeDocEvents();

    const { resources, plugins } = this;

    const result = await this.lifeFunc({
      ...this.props,
      first: this._firstInit,
      resources: resources.instances as any,
      plugins: plugins.instances as any,
      preload: (...urls: string[]) => this.preload(...urls),
      on: (event: HtmlDocumentEvent, callback: (e: any) => void) =>
        this.subscribeDocEvent(event, callback),
      onKey: (key: KeyboardKeys, callback: (e: KeyboardEvent) => void) => {
        this.subscribeDocEvent<KeyboardEvent>('keydown', (e) => {
          if (e.key === key) callback(e);
        });
      },
      update: (path?: Path<TSettings>) => this.onUpdateTriggered.next(path),
      include: this.include,
    } as SketchInitProps<
      TSettings,
      PluginsFromCtors<TPlugins>,
      ResourcesFromCtors<TResources>
    >);

    this._firstInit = false;

    if (typeof result == 'function') {
      // If the life function returns a function, it is the render function
      this.lifeObject.render = result;
    } else {
      // If the life function returns an object, it is the life object
      Object.assign(this.lifeObject, result);
    }
  }
  //#endregion

  //#region Update props
  updateProps(csProps: CanvasSketchProps) {
    Object.assign(this.props, csProps, {
      settings: this.settings,
      context: this.dContext,
    });
  }
  //#endregion

  //#region Drawing context
  createDrawingContext(csProps: CanvasSketchProps) {
    const { context } = this.settings.canvas.render;
    const dContext = {
      p: csProps.p5,
      d2: context != 'webgl' ? (csProps.context as any) : undefined,
      gl: context == 'webgl' ? (csProps.context as any) : undefined,
    } as DrawingContext;

    this.dContext = dContext;

    return dContext;
  }
  //#endregion

  //#region Third party libraries
  private async disposeThirdParties() {
    this._threeRenderer?.dispose();

    await this._toneContext?.close();
    this._toneContext?.dispose();
  }

  include: IncludeLibDelegates = (arg: any) => {
    if (arg.WebGLRenderer) return this.createThreeRenderer(arg);
    else if (arg.Context) return this.createToneContext(arg);
  };

  private _threeRenderer: WebGLRenderer;
  createThreeRenderer: ThreeRendererCtor = <T extends THREE>(three: T) => {
    const { props, dContext } = this;
    const renderer = new three.WebGLRenderer({ context: dContext.gl });

    renderer.setSize(props.width, props.height);
    this._threeRenderer = renderer;

    return renderer as any;
  };

  private _toneContext: Tone.Context;
  createToneContext: ToneContextCtor = <T extends TONE>(tone: T) => {
    const context = new tone.Context();

    this._toneContext = context;
    tone.setContext(context);

    return context as any;
  };
  //#endregion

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

  //#region Dispose previous sketch
  disposeCanvasSketch() {
    if (this.sketchManager) {
      this.sketchManager.unload();
      this.sketchManager.unmount();
      this.sketchManager.destroy();

      // Dispose of thee three.js renderer if it exists
      this.disposeThirdParties();

      this.lifeObject?.clean?.(this.props);
    }
  }

  //#endregion

  //#region Create render function
  createRenderFunction(): SketchRender<TSettings, TPlugins, TResources> {
    const { projection } = this.props;

    if (projection?.enable) {
      // Projection enabled render
      return ({ d2, width, height }) => {
        d2.clearRect(0, 0, width, height);

        if (projection?.multi) {
          // Multi display projection mapping
          // Call the render function with a multi display projection mapping callback
          this.lifeObject.render({
            ...this.props,
            multiMapping: (...displays) =>
              this.projection.render(this.dContext, ...displays),
          } as any);
        } else {
          // Single display projection mapping
          if (this.projection.anySurfaces)
            this.projection.render(this.dContext, (dContext) => {
              this.lifeObject.render({
                ...this.props,
                context: dContext,
              } as any);
            });
        }
      };
    } else {
      // Simple render
      return () => this.lifeObject.render(this.props);
    }
  }
  //#endregion

  //#region Extensions
  async createAllExtensionInstances(change: SketchSettingsChange<TSettings>) {
    // Create resource instances
    this.props.resources = (await this.createResourceInstances(change)) as any;

    // Create plugin APIs
    const apis = await this.createPluginInstances(change);

    // Dispose the previous APIs if they exist
    for (const name in this.plugins.factories) delete this.props[name];

    // Update the props object with the final APIs
    mergeToOrigin(this.props, apis as any);
  }

  private async createExtensionFactories<T extends Extension>(
    root: string,
    ctors: Record<string, Ctor<T>>,
  ) {
    const factories: Record<string, T> = {};
    if (ctors) {
      const settings = (this.settings[root] ??= {});

      // Instantiate resource factories
      for (const name in ctors) {
        const ctor = ctors[name] as Ctor<T>;
        factories[name] = await this.createExtensionFactory<T>(
          ctor,
          name,
          settings,
        );
      }
    }
    return factories;
  }

  private async createExtensionFactory<T extends Extension>(
    ctor: Ctor<T>,
    name?: string,
    settings?: any,
  ) {
    const factory = new ctor();

    // Assign user provided name
    if (name) factory.name = name;
    // Or assign the factory's name property - the default name
    else name = factory.name;

    // Get the options object from the settings
    // If it doesn't exist, create an empty object
    let options: any;
    if (settings) {
      options = settings?.[name] as any;
      if (!options) options = settings[name] = {} as any;
    } else options = {};

    // Populate the options object with the defaults
    defaults(options, factory.defaults);

    // Assign the options object to the factory
    factory.options = options;

    if (factory.initialize) await factory.initialize(this.context);

    return factory;
  }

  private async createExtensionInstances<
    TExtension extends Extension<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionOptions,
  >(
    root: string,
    extensions: Extensions<TExtension, TInstance, TOptions>,
    didChangeCallback: (name: string, options: TOptions) => boolean,
    preCreateCallback?: (
      name: string,
      options: TOptions,
      factory: TExtension,
    ) => Promise<void>,
  ) {
    const { factories, instances } = extensions;
    const settings = this.settings[root] as any;

    for (const name in factories) {
      const factory = factories[name];
      let options = settings[name] as TOptions;

      // If the change affects the extension, create the instance
      if (didChangeCallback(name, options)) {
        let instance = instances[name];

        // Dispose the previous instance if it exists
        if (instance) {
          await instance.dispose();
          delete instances[name];
        }

        if (!defaultTrue(options.enable)) continue;

        if (preCreateCallback) await preCreateCallback(name, options, factory);

        instance = instances[name] = await factory.createInstance(this.context);
        instance.name = name;
      }
    }

    return instances;
  }

  //#region Resources
  resources: Extensions<Resource, ResourceInstance, ResourceOptions> = {
    factories: {},
    instances: {},
  };

  async createResourceFactories() {
    this.resources.factories = await this.createExtensionFactories(
      'resources',
      this.options.resources,
    );
  }

  async createResourceInstances(change: SketchSettingsChange<TSettings>) {
    return this.createExtensionInstances('resources', this.resources, (name) =>
      change.affected(`resources.${name}` as any),
    );
  }

  prepareExtensionsBindings<
    TExtension extends Extension<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionOptions,
  >(root: string, extensions: Extensions<TExtension, TInstance, TOptions>) {
    const { factories } = extensions;
    let bindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(factories)) {
      if (instance.bindings)
        bindings.push(
          mapObject(instance.bindings, (key, value) => [
            `${root}.${name}.${key}`,
            value,
          ]), // Add the extension root to the path
        );
    }

    return bindings;
  }

  prepareResourceBindings() {
    if (!this.options.resources) return [];

    return this.prepareExtensionsBindings('resources', this.resources);
  }

  getResourceByType(type: Ctor<Resource>) {
    return Object.entries(this.resources.factories).find(
      ([_, resource]) => resource instanceof type,
    )[1];
  }

  getResourceInstance<T extends ResourceInstance>(
    type: Ctor<Resource>,
    name?: string,
  ): T {
    const { instances } = this.resources;
    const entries = Object.entries(instances);
    const filterByType = entries.filter(
      ([_, instance]) => instance.type === type,
    );

    if (!filterByType.length) return null;

    if (!name || !instances[name]) return filterByType[0][1] as T;

    return instances[name] as T;
  }

  getResourceNames<TResource extends Resource>(type: Ctor<TResource>) {
    const { factories } = this.resources;
    const entries = Object.entries(factories);
    const filterByType = entries.filter(
      ([_, instance]) => instance.constructor === type,
    );

    return filterByType.map(([name]) => name);
  }
  //#endregion

  //#region Plugins
  plugins: Extensions<Plugin, PluginAPI, PluginOptions> = {
    factories: {},
    instances: {},
  };

  async createPluginFactories() {
    this.plugins.factories = await this.createExtensionFactories(
      'plugins',
      this.options.plugins,
    );
    
  }


  async createPluginInstances(change: SketchSettingsChange<TSettings>) {
    // TODO: Auto create the resource if it doesn't exist
    return this.createExtensionInstances(
      'plugins',
      this.plugins,
      (name, options) =>
        change.affected(`plugins.${name}` as any) ||
        change.affected(`resources.${options.resource}` as any),
      async (_, __, plugin) => {
        await this.resolvePluginResources(plugin);
      },
    );
  }

  private async resolvePluginResources(plugin: Plugin) {
    for (const type of arrayOrObject(plugin.resourceType)) {
      let instance = this.getResourceInstance(type, plugin.options.resource);

      if (!instance) instance = await this.createDefaultResource(type);

      plugin.options.resource = instance.name;
    }
  }

  async createDefaultResource(type: Ctor<Resource>) {
    const { factories, instances } = this.resources;

    // Create a new resource factory
    const factory = await this.createExtensionFactory(type);
    factories[factory.name] = factory;

    // Create a new resource instance
    const instance = await factory.createInstance(this.context);

    // Assign the default name to the instance - factory's name property
    instance.name = factory.name;
    instances[factory.name] = instance;

    return instance;
  }

  validateResourceType(resourceType: Ctor<Resource>) {
    // const resource = this.getResourceInstance(resourceType);
    // if (!resource) {
    // }
  }

  preparePluginBindings() {
    if (!this.options.plugins) return [];

    return this.prepareExtensionsBindings('plugins', this.plugins);
  }
  //#endregion
  //#endregion

  //#region Getters and setters
  prepareBindings() {
    const { bindings } = this.options;

    return [
      ...this.prepareResourceBindings(),
      ...this.preparePluginBindings(),
      ...arrayOrObject(bindings),
      IgraDefaults.bindings ?? {},
    ];
  }

  preparePaneOptions(): SketchPaneOptions<TSettings> {
    const { pane, ignore } = this.options;

    return {
      ...(IgraDefaults.pane ?? {}),
      ...(pane ?? {}),
      bindings: this.prepareBindings(),
      ignore: ignore ?? [],
    };
  }
  //#endregion

  //#region Canvas sketch settings
  prepareCanvasSketchSettings() {
    const {
      canvas,
      canvas: { animation, dimensions: size },
    } = this.settings;

    const duration = animation.duration || null;
    const totalFrames = animation.totalFrames || null;
    const canvasSettings: CanvasSketchSettings = {};

    // Set dimensions if they are provided
    if (size.width || size.height)
      canvasSettings.dimensions = [
        size.width || window.innerWidth,
        size.height || window.innerHeight,
      ];
    else delete size.units;

    delete size.width;
    delete size.height;

    Object.assign(canvasSettings, {
      ...canvas.render,
      ...canvas.dimensions,
      ...canvas.export,
      ...{
        ...animation,
        frame: this.props.frame ?? 0,
        duration,
        totalFrames: duration ? undefined : totalFrames,
      },
      p5: this.options.p5 ? { p5 } : undefined,
    });

    return canvasSettings;
  }
  //#endregion

  //#region Run the system
  async run(change: SketchSettingsChange<TSettings>) {
    // If the mapping settings have changed, refresh the mapping
    // if (change.affected('mapping' as any)) this.projection?.refresh();

    // Clean up previous sketch
    this.disposeCanvasSketch();
    this.disposeThirdParties();

    // Run canvas sketch and assign the sketch manager to the context
    this.sketchManager = await canvasSketch(
      async (firstProps: CanvasSketchProps) => {
        // const { p5: p, width, height } = firstProps;

        const drawingContext = this.createDrawingContext(firstProps);

        // Assign first canvas-sketch props + settings + drawing context
        Object.assign(this.props, {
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
        await this.initLife();

        // Create render function
        // Either a simple render or a projection enabled render will be returned
        const render = this.createRenderFunction();

        return {
          resize: (csProps: CanvasSketchProps) => {
            // If the dimensions are the same, do nothing
            const { width, height } = csProps;

            if (this.props.width === width && this.props.height === height)
              return;

            // Update the state object
            this.updateProps(csProps);

            // Call the resize function if provided
            if (this.lifeObject?.resize) this.lifeObject.resize(this.props);
          },
          render: (csProps: CanvasSketchProps) => {
            this.updateProps(csProps);

            this.pane?.fpsBegin();
            render(this.props);
            this.pane?.fpsEnd();
          },
        };
      },
      this.prepareCanvasSketchSettings(),
    );
  }
  //#endregion
}
