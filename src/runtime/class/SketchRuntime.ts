import { SketchPane } from '@core/runtime/sketch-pane/SketchPane.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchContext } from './SketchContext.js';
import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/types/plugins/Plugin.js';
import {
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourcesFromCtors,
} from '@core/resources/types/Resource.js';
import { CanvasSketchProps, SketchProps } from '../types/SketchProps.js';
import { SketchRender } from '../types/SketchLife.js';
import canvasSketch from 'canvas-sketch';
import $ from 'jquery';
import { Subject } from 'rxjs';
import { Path } from '@core/types/utils.js';
import { HtmlDocumentEvent } from '@core/dom.js';
import { WebGLRenderer } from 'three';
import {
  AttachLibDelegates,
  THREE,
  ThreeRendererCtor,
  TONE,
  ToneContextCtor,
} from '../types/SketchLibs.js';
import * as Tone from 'tone';
import { SketchLife } from './SketchLife.js';
import { Sketch } from '@core/types/sketch/Sketch.js';
import { RenderContext } from '@core/runtime/types/RenderContext.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import p5 from 'p5';
import { mergeToOrigin } from '@core/merge.js';
import { defaultTrue, arrayOrObject } from '@core/misc.js';
import { mapObject } from '@core/object.js';
import { ResourceOptions } from '@core/resources/types/ResourceOptions.js';
import { Ctor } from '@core/types/Ctor.js';
import {
  ExtensionFactory,
  ExtensionInstance,
  ExtensionFactoryOptions,
  ExtensionSet,
} from '@core/internal/types/extensions/index.js';
import {
  SketchPaneBindings,
  SketchPaneOptions,
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/index.js';
import { IgraDefaults } from '../defaults.js';
import { defaults } from '@core/defaults.js';
import { PluginOptions } from '@core/internal/types/plugins/PluginOptions.js';
import logger from '@core/internal/logger.js';
import _ from 'lodash';
import { matchFromArray } from '@core/regex.js';
import { SketchStore } from './SketchStore.js';

export class SketchRuntime<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(public context: SketchContext<TSettings, TPlugins, TResources>) {
    this.settings = context.settings;
    this.options = context.options;
    this.life = context.life;
    this.store = context.store;
    this.sketch = context.sketch;
  }

  //#region Fields
  settings: TSettings;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  store: SketchStore<TSettings>;
  sketch: Sketch<TSettings>;
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  > = {} as any;
  life: SketchLife<TSettings, TPlugins, TResources>;
  rContext: RenderContext;
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  // projection?: Projection;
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

    // Create resource instances
    await this.createResourceInstances();

    // Hide the loader
    this.context.ui.loader('hide');

    // Create plugin APIs
    await this.createPluginInstances();

    // Headless life initialization
    await this.life.headlessInit(this);

    // ----------------------
    // This is the point where we know the settings object was fully populated by there different extensions
    // ----------------------

    // Validate the stored settings
    // The user might have changed the settings object in code - therefore needing to get rid of the stored one
    this.validateStoredSettings();

    // Initialize the sketch pane
    this.createPane();

    //#region Runtime events
    // User triggered an update using the update() function
    // Meaning, he has changed the settings object in code and wants a reinitialization
    this.onUpdateTriggered.subscribe((path) => {
      this.store.settings = this.settings;
      this.run(new SketchSettingsChange(path));
    });

    // Subscribe to the pane's sketch change
    // Sketch changes include specific fields in the sketch's object - but not the settings
    this.pane.onSketchChanged.subscribe((sketch) => {
      // Update the sketch in the store
      this.store.sketch = sketch;
    });

    // Subscribe to the pane's settings change event
    // This event is triggered when the settings change in the pane
    this.pane.onSettingsChanged.subscribe((change) => {
      // Update the settings in the store
      this.store.settings = this.settings;
      // Reinitialize the system if the state broke
      if (this.didStateBreak(change)) this.run(change);
    });

    // Subscribe to the pane's settings reset callback
    // Meaning the user has clicked the reset button in the pane
    this.pane.onResetClicked.subscribe(() => {
      // Reset the settings to the original settings
      mergeToOrigin(this.settings, this.store.originalSettings);
    });

    // Init the pane
    await this.pane.init();

    // Subscribe to the projection system changes
    // runtime.projection?.onChanged.subscribe(() => {
    //   store.settings = settings;
    //   run(false);
    // });
    //#endregion
  }

  async reinit(change: SketchSettingsChange<TSettings>) {
    // Create resource instances
    await this.createResourceInstances(change);

    // Create plugin APIs
    await this.createPluginInstances(change);
  }

  private createPane() {
    this.pane = new SketchPane(
      this.preparePaneOptions(),
      this.sketch,
      this.settings,
    );
  }
  //#endregion

  //#region Validate store
  // If the user provides the same settings object in code, we should keep the session settings
  // As to preserve the changes made by the user in the session
  // If the user provides a new settings object in code, we should start afresh
  validateStoredSettings() {
    // Original settings - the settings provided by the user in their code
    const originalSettings = this.store.originalSettings;
    // Check if there are any stored original settings and if they are loyal to the provided settings
    const loyal =
      !!originalSettings && _.isEqual(this.settings, originalSettings);

    if (loyal) {
      // If the settings are loyal, we should merge the session settings with the provided settings
      mergeToOrigin(this.settings, this.store.settings);
      // And store the merged settings
      this.store.settings = this.settings;
    } else {
      // If the settings are not loyal, we should store the provided settings as the original settings
      this.store.originalSettings = this.settings;
      // And store the provided settings as the session settings
      this.store.settings = this.settings;
    }
  }
  //#endregion

  //#region Update props
  updateProps(csProps: CanvasSketchProps) {
    Object.assign(this.props, {
      ...csProps, // First canvas-sketch props
      settings: this.settings, // Settings object - overwriting the canvas-sketch settings
      context: this.rContext, // Drawing context as the props context field - overwriting the canvas-sketch context
      ...this.rContext, // Deconstruct drawing context as well - for d2, gl, and p comfort
    });
  }
  //#endregion

  //#region Attaching 3rd party libraries
  private async disposeAttachedLibs() {
    this._threeRenderer?.dispose();

    await this._toneContext?.close();
    this._toneContext?.dispose();
  }

  attach: AttachLibDelegates = (arg: any) => {
    if (arg.WebGLRenderer) return this.createThreeRenderer(arg);
    else if (arg.Context) return this.createToneContext(arg);
  };

  private _threeRenderer: WebGLRenderer;
  createThreeRenderer: ThreeRendererCtor = <T extends THREE>(three: T) => {
    const { props, rContext } = this;
    const renderer = new three.WebGLRenderer({ context: rContext.gl });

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
  disposeCurrent() {
    if (this.sketchManager) {
      this.sketchManager.unload();
      this.sketchManager.unmount();
      this.sketchManager.destroy();
    }

    // Unsubscribe from document events
    this.unsubscribeDocEvents();

    // Dispose of thee three.js renderer if it exists
    this.disposeAttachedLibs();

    // Run life clean function if provided
    this.life?.clean?.(this.props);
  }
  //#endregion

  //#region Create render function
  createRenderFunction(): SketchRender<TSettings, TPlugins, TResources> {
    return () => this.life.render(this.props);
    // const { projection } = this.props;

    // if (projection?.enable) {
    //   // Projection enabled render
    //   return ({ d2, width, height }) => {
    //     d2.clearRect(0, 0, width, height);

    //     if (projection?.multi) {
    //       // Multi display projection mapping
    //       // Call the render function with a multi display projection mapping callback
    //       this.lifeObject.render({
    //         ...this.props,
    //         multiMapping: (...displays) =>
    //           this.projection.render(this.rContext, ...displays),
    //       } as any);
    //     } else {
    //       // Single display projection mapping
    //       if (this.projection.anySurfaces)
    //         this.projection.render(this.rContext, (rContext) => {
    //           this.lifeObject.render({
    //             ...this.props,
    //             context: rContext,
    //           } as any);
    //         });
    //     }
    //   };
    // } else {
    //   // Simple render
    //   return () => this.lifeObject.render(this.props);
    // }
  }
  //#endregion

  //#region Extensions
  private async createExtensionFactories<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionFactoryOptions,
  >(
    extensions: ExtensionSet<TFactory, TInstance, TOptions>,
    ctors: Record<string, Ctor<TFactory>>,
  ) {
    const factories: Record<string, TFactory> = {};

    if (ctors) {
      const settings = ((this.settings as any)[extensions.root] ??= {});

      // Instantiate resource factories
      for (const name in ctors) {
        const ctor = ctors[name] as Ctor<TFactory>;
        factories[name] = await this.createExtensionFactory(
          ctor,
          settings,
          name,
        );
      }
    }

    extensions.factories = factories;
  }

  private async createExtensionFactory<TFactory extends ExtensionFactory>(
    ctor: Ctor<TFactory>,
    settings?: Record<string, ExtensionFactoryOptions>,
    name?: string,
  ) {
    const factory = new ctor();

    // Assign user provided name
    if (name) factory.name = name;
    // Or assign the factory's name property - the default name - when creating a default factory
    else name = factory.name;

    // Get the options object from the settings
    // If it doesn't exist, create an empty object
    let options: ExtensionFactoryOptions;
    if (settings) {
      options = settings?.[name];
      if (!options) options = settings[name] = {};
    } else options = {};

    // Populate the options object with the defaults
    defaults(options, factory.defaults);

    // Assign the options object to the factory
    factory.options = options;

    if (factory.initialize) await factory.initialize(this.context);

    return factory;
  }

  private async createExtensionInstances<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionFactoryOptions,
  >(
    extensions: ExtensionSet<TFactory, TInstance, TOptions>,
    shouldCreate: (name: string, options: TOptions) => boolean,
    preCreate?: (
      factory: TFactory,
      name: string,
      options: TOptions,
    ) => Promise<void>,
  ) {
    const { factories, instances } = extensions;
    const settings = this.settings[extensions.root] as any;

    for (const name in factories) {
      const factory = factories[name];
      let options = settings[name] as TOptions;

      // If the change affects the extension, create the instance
      if (shouldCreate(name, options)) {
        let instance = instances[name];

        // Dispose the previous instance if it exists
        if (instance) {
          await instance.dispose();
          delete instances[name];
        }

        if (!defaultTrue(options.enable)) continue;

        if (preCreate) await preCreate(factory, name, options);

        instance = instances[name] = await factory.createInstance(this.context);
        instance.name = name;
      }
    }

    return instances;
  }

  didExtensionsStateBreak<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionFactoryOptions,
  >(
    extensions: ExtensionSet<TFactory, TInstance, TOptions>,
    change: SketchSettingsChange<TSettings>,
  ) {
    const { factories } = extensions;
    const predicate = matchFromArray(change.path, 'end');
    const root = extensions.root;

    for (const [name, factory] of Object.entries(factories)) {
      if (change.affected(`${root}.${name}`)) {
        if (!factory.breaking) return true;

        if (
          factory.breaking
            .map((path) => `${root}.${name}.${path}`)
            .some(predicate)
        )
          return true;
      }
    }

    return false;
  }
  //#region Resources
  resources: ExtensionSet<Resource, ResourceInstance, ResourceOptions> = {
    root: 'resources',
    factories: {},
    instances: {},
  };

  async createResourceFactories() {
    await this.createExtensionFactories(this.resources, this.options.resources);
  }

  async createResourceInstances(change?: SketchSettingsChange<TSettings>) {
    this.props.resources = (await this.createExtensionInstances(
      this.resources,
      (name) => !change || change.affected(`resources.${name}`),
    )) as any;
  }

  prepareExtensionsBindings<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance,
    TOptions extends ExtensionFactoryOptions,
  >(root: string, extensions: ExtensionSet<TFactory, TInstance, TOptions>) {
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
  plugins: ExtensionSet<Plugin, PluginAPI, PluginOptions> = {
    root: 'plugins',
    factories: {},
    instances: {},
  };

  async createPluginFactories() {
    await this.createExtensionFactories(this.plugins, this.options.plugins);
  }

  async createPluginInstances(change?: SketchSettingsChange<TSettings>) {
    const apis = await this.createExtensionInstances(
      this.plugins,
      (name, options) =>
        !change ||
        change.affected(`plugins.${name}`) ||
        change.affected(`resources.${options.resource}`),
      async (plugin) => {
        await this.resolvePluginResources(plugin);
      },
    );

    // Remove all plugin APIs from props - every single one
    for (const name in this.plugins.factories) delete this.props[name];

    // Update the props object with the final APIs
    mergeToOrigin(this.props, apis as any);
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
    const factory = await this.createExtensionFactory(
      type,
      this.settings.resources,
    );
    factories[factory.name] = factory;

    // Create a new resource instance
    const instance = await factory.createInstance(this.context);

    // Assign the default name to the instance - factory's name property
    instance.name = factory.name;
    instances[factory.name] = instance;

    logger.info(
      `Resource of type ${type.name} was created automatically for plugin ${factory.name}, because none was configured.`,
    );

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
    // Clone
    const general = _.cloneDeep(this.settings.general);

    // Deconstruct
    const { dimensions, animation, output } = general;
    let { gl } = general;
    let { fps, duration } = animation;
    let { width, height } = dimensions;

    // The reason for deleting properties is not to supply canvas-sketch with anything unnecessary
    delete general.dimensions;
    delete general.animation;
    delete general.output;
    delete general.gl;
    delete dimensions.width;
    delete dimensions.height;

    // If zero, then undefined
    duration = duration || undefined;
    fps = fps || undefined;

    // Either duration or totalFrames should be provided - or neither
    const totalFrames = !!duration
      ? undefined
      : animation.totalFrames || undefined;

    // Playback rate is set to throttle if fps is provided
    // Otherwise, it is the maximum possible by providing undefined for both fps and playbackRate
    let playbackRate = undefined;
    if (fps) playbackRate = 'throttle';

    // First construct the canvas-sketch settings object
    const canvasSettings: CanvasSketchSettings = {
      ...general,
      fps,
      playbackRate,
      context: gl.includes('yes') ? 'webgl' : '2d',
      flush: gl.includes('flush'),
    } as any;

    // Set dimensions if they are provided
    if (width || height)
      canvasSettings.dimensions = [
        width || window.innerWidth,
        height || window.innerHeight,
      ];
    // Remove units if dimensions are not provided
    else delete dimensions.units;

    // Assign the rest of the settings
    Object.assign(canvasSettings, {
      ...dimensions,
      ...output,
      ...{
        ...animation,
        frame: this.props.frame ?? 0,
        duration,
        totalFrames,
      },
      p5: this.options.p5 ? { p5 } : undefined,
    });

    return canvasSettings;
  }
  //#endregion

  //#region Create render context
  createRenderContext(csProps: CanvasSketchProps) {
    const { gl } = this.settings.general;
    const rContext = {
      p: csProps.p5,
      d2: !gl.includes('gl') ? (csProps.context as any) : undefined,
      gl: gl.includes('gl') ? (csProps.context as any) : undefined,
    } as RenderContext;

    return rContext;
  }
  //#endregion

  //#region Did state break
  didStateBreak(change: SketchSettingsChange<TSettings>) {
    if (this.options.allBreaking || change.affected('general')) return true;

    if (this.didExtensionsStateBreak(this.resources, change)) return true;
    if (this.didExtensionsStateBreak(this.plugins, change)) return true;

    const breaking = this.options.breaking ?? [];

    if (!breaking.length) return false;

    const predicate = matchFromArray(change.path, 'end');

    return breaking.some(predicate);
  }
  //#endregion

  //#region Run the system
  async run(change?: SketchSettingsChange<TSettings>) {
    // If the mapping settings have changed, refresh the mapping
    // if (change.affected('mapping')) this.projection?.refresh();

    // Create resources and plugins if necessary
    if (change) await this.reinit(change);

    // Clean up previous sketch
    this.disposeCurrent();

    // Run canvas sketch and assign the sketch manager to the context
    this.sketchManager = await canvasSketch(
      async (firstProps: CanvasSketchProps) => {
        // const { p5: p, width, height } = firstProps;

        // Create drawing context
        this.rContext = this.createRenderContext(firstProps);

        // Assign first canvas-sketch props + settings + drawing context
        this.updateProps(firstProps);

        // Initialize projection mapping
        // this.projection.init(renderContext);

        // Initialize the sketch life object
        // This is called here to allow the props object to be populated by canvas-sketch
        // The life function is called with the props object
        await this.life.init(this);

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
            if (this.life?.resize) this.life.resize(this.props);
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

    // Initialize or reinitialize the runtime
    this.context.ui.update();
  }
  //#endregion
}
