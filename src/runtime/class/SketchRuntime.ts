import { SketchPane } from '@core/runtime/sketchpane/SketchPane.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchContext } from './SketchContext.js';
import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/types/plugins/Plugin.js';
import {
  InferResourceInstance,
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourcesFromCtors,
} from '@core/resources/types/index.js';
import { CanvasSketchProps, SketchProps } from '../types/SketchProps.js';
import { SketchRender } from '../types/SketchLifeCallbacks.js';
import canvasSketch from 'canvas-sketch';
import $ from 'jquery';
import { Subject } from 'rxjs';
import { Path } from '@core/types/utils.js';
import { createOffscreenCanvas, HtmlDocumentEvent } from '@core/dom.js';
import { WebGLRenderer } from 'three';
import {
  AttachLibFunction,
  THREE,
  ThreeRendererCtor,
  TONE,
  ToneContextCtor,
} from '../types/SketchLibs.js';
import * as Tone from 'tone';
import { SketchLife } from './SketchLife.js';
import { Sketch } from '@core/types/sketch/Sketch.js';
import { RenderContext } from '@core/runtime/types/RenderContext.js';
import _p5 from 'p5';
import { mergeToOrigin } from '@core/merge.js';
import { defaultTrue, arrayOrObject, promisedTimeout } from '@core/misc.js';
import { mapObject } from '@core/object.js';
import {
  InferResourceOptions,
  ResourceOptions,
} from '@core/resources/types/ResourceOptions.js';
import { Ctor } from '@core/types/Ctor.js';
import {
  ExtensionFactory,
  ExtensionInstance,
  ExtensionOptions,
  ExtensionSet,
} from '@core/internal/types/extensions/index.js';
import {
  SketchPaneBindings,
  SketchPaneOptions,
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/index.js';
import { defaults } from '@core/defaults.js';
import { PluginOptions } from '@core/internal/types/plugins/PluginOptions.js';
import logger from '@core/internal/logger.js';
import _ from 'lodash';
import { matchFromArray } from '@core/regex.js';
import { SketchStore } from './SketchStore.js';
import {
  Effect,
  EffectInstance,
  EffectOptions,
} from '@core/art/effects/index.js';
import hotkeys, { Hotkeys } from 'hotkeys-js';
import { toCanvasSketchSettings } from '@core/types/sketch/SketchGeneralSettings.js';
import RecordRTC, { invokeSaveAsDialog } from 'recordrtc';
import { AudioResource, AudioResourceInstance } from '@core/resources/index.js';
import { Vector } from '@core/art/vector.js';
import { RGBA } from '@core/art/style/index.js';

export class SketchRuntime<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(public context: SketchContext<TSettings, TPlugins, TResources>) {
    this.settings = context.settings;
    this.name = this.settings.name;
    this.options = context.options;
    this.life = context.life;
    this.store = context.store;
    this.sketch = context.sketch;
    this.props.sketchContext = context;
  }

  //#region Fields
  settings: TSettings;
  name: string;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  store: SketchStore<TSettings>;
  sketch: Sketch<TSettings>;
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  > = {} as any;
  csProps: CanvasSketchProps;
  life: SketchLife<TSettings, TPlugins, TResources>;
  renderContext: {
    main: RenderContext;
    dom?: RenderContext<HTMLCanvasElement>;
  };
  sketchManager?: any;
  pane?: SketchPane<TSettings>;
  // projection?: Projection;
  //#endregion

  //#region Events
  onUpdateTriggered: Subject<Path<TSettings>> = new Subject();
  //#endregion

  //#region Init
  async init() {
    // Set the title according to the sketch name
    document.title = `${this.settings.name}`;

    // Create resource factories
    await this.createResourceFactories();

    // Create plugin instances
    await this.createPluginFactories();

    // Create effect factories
    await this.createEffectFactories();

    // Create resource instances
    await this.createResourceInstances();

    // Hide the loader
    this.context.ui.loader('hide');

    // Create plugin APIs
    await this.createPluginInstances();

    // Headless life initialization (pseudo canvas-sketch run)
    await this.life.headlessInit(this);

    // Create effect instances
    await this.createEffectInstances();

    // Load the stored settings
    // If the user has changed the settings object in code - we will get rid of the stored ones
    // CONSIDER: Keeping the stored settings in the localStorage instead of sessionStorage
    this.loadStoredSettings();

    // Initialize the sketch pane
    await this.createPane();

    // Subscribe to various events
    this.subscribeEvents();

    // Subscribe hotkeys - various key combos to trigger actions
    this.subscribeHotkeys();

    // Show the pane
    this.pane.show();

    this.startResourceInstances();
  }

  async reinit(change: SketchSettingsChange<TSettings>) {
    // Create resource instances
    await this.createResourceInstances(change);

    // Create plugin APIs
    await this.createPluginInstances(change);

    // Create effect instances
    await this.createEffectInstances(change);

    this.startResourceInstances();
  }
  //#endregion

  //#region Runtime events
  private subscribeEvents() {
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
      // If animation is disabled, we should rerender the sketch
      // Reinitialize the system if the state broke
      if (this.didStateBreak(change)) this.run(change);
      else if (!this.settings.general.animation.animate) this.csProps.render();
    });

    // Subscribe to the pane's settings reset callback
    // Meaning the user has clicked the reset button in the pane
    this.pane.onResetClicked.subscribe(() => {
      // Reset the settings to the original settings
      mergeToOrigin(this.settings, this.store.originalSettings);
    });

    // Subscribe to the projection system changes
    // runtime.projection?.onChanged.subscribe(() => {
    //   store.settings = settings;
    //   run(false);
    // });
  }
  //#endregion

  //#region Hotkeys
  private subscribeHotkeys() {
    const _hotkeys = hotkeys as any as Hotkeys; // Something is f'ed with the library

    _hotkeys('ctrl+s', (e) => {
      e.preventDefault();
      this.exportImage();
    });

    _hotkeys('ctrl+shift+s', (e) => {
      e.preventDefault();
      this.toggleVideo();
    });
  }
  //#endregion

  //#region Exporting
  private get exportFilename() {
    // Get the current date and time
    const formattedDate = new Date()
      .toISOString()
      .replace(/[:.]/g, '-') // Replace invalid filename characters
      .replace('T', '_')
      .split('Z')[0]; // Remove the trailing 'Z'

    return `${this.name}_${formattedDate}`;
  }

  //#region Export image
  exportImage() {
    const { type, quality } = this.settings.general.export.image;

    // Download the image
    this.renderContext.dom.downloadAsImage(
      type,
      quality / 100,
      this.exportFilename,
    );
  }
  //#endregion

  //#region Export video
  private _recorder: RecordRTC;
  toggleVideo() {
    if (this._recorder) this.stopVideo();
    else this.startVideo();
  }

  startVideo() {
    if (this._recorder) return;

    const { fps: animationFps } = this.settings.general.animation;
    const {
      fps,
      videoMBitsPerSecond,
      audioKBitsPerSecond,
      codec,
      type,
      sampleRate,
    } = this.settings.general.export.video;

    var stream = this.createMediaStream();

    this._recorder = new RecordRTC(stream, {
      type: 'video',
      mimeType: `video/${type};codecs=${codec}` as any,
      frameRate: fps || animationFps || 60,
      audioBitsPerSecond: audioKBitsPerSecond * 1000,
      videoBitsPerSecond: videoMBitsPerSecond * 1000 * 1000,
      sampleRate,
      desiredSampRate: sampleRate,
    });

    this._recorder.startRecording();
  }

  createMediaStream() {
    const canvasStream = this.renderContext.dom.canvas.captureStream();
    const audioStream = this.getResourcesAudioStream();

    var stream = new MediaStream();
    stream.addStreamTracks(audioStream);
    stream.addStreamTracks(canvasStream);
    return stream;
  }

  stopVideo() {
    if (!this._recorder) return;

    const { type } = this.settings.general.export.video;

    this._recorder.stopRecording(() => {
      this._recorder.save(`${this.exportFilename}.${type}`);
      this._recorder = null;
    });
  }
  //#endregion

  //#endregion

  //#region Create pane
  private async createPane() {
    this.pane = new SketchPane(
      this.preparePaneOptions(),
      this.sketch,
      this.settings,
    );

    const connected = await promisedTimeout(() => this.pane.connect(), 1000);

    if (!connected) this.pane.init();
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
      async (csProps: CanvasSketchProps) => {
        // Apply first canvas-sketch props
        this.firstProps(csProps);

        const applyEffects = this.anyEffectsEnabled();
        if (applyEffects) {
          // Create offscreen render context if any effects are enabled
          // This is done to force the user to render onto an offscreen canvas
          // Which will then be used to render the to the main canvas while applying the effects
          this.renderContext = {
            main: this.createOffscreenRenderContext(),
            dom: this.createRenderContext(),
          };
        } else {
          const rContext = this.createRenderContext();

          this.renderContext = {
            main: rContext,
            dom: rContext,
          };
        }

        // Update props, after the creation of the render contexts
        this.updateProps(csProps);

        // Initialize projection mapping
        // this.projection.init(renderContext);

        // Initialize the sketch life object
        // This is called here to allow the props object to be populated by canvas-sketch
        // The life function is called with the props object
        await this.life.init(this);

        // Create render function
        // Either a simple render or a projection enabled render will be returned
        const render = this.createRenderFunction();
        const { resize, begin, end } = this.life.callbacks;
        const bgColor = RGBA.resolve(this.settings.background);

        return {
          resize: (csProps: CanvasSketchProps) => {
            // If the dimensions are the same, do nothing
            const { width, height } = csProps;

            if (this.props.width === width && this.props.height === height)
              return;

            // Update the state object
            this.updateProps(csProps);

            // Call the resize function if provided
            if (resize) resize(this.props);
          },
          render: (csProps: CanvasSketchProps) => {
            this.updateProps(csProps, false);

            if (bgColor) this.renderContext.main.setBackground(bgColor);

            this.pane?.fpsBegin();
            render(this.props);
            if (applyEffects) this.applyEffects();
            this.pane?.fpsEnd();
          },
          begin: begin
            ? (csProps: CanvasSketchProps) => {
                this.updateProps(csProps, false);

                begin(this.props);
              }
            : undefined,
          end: end
            ? (csProps: CanvasSketchProps) => {
                this.updateProps(csProps, false);

                end(this.props);
              }
            : undefined,
        };
      },
      this.prepareCanvasSketchSettings(),
    );

    // Initialize or reinitialize the runtime
    this.context.ui.update();

    // Connect the pane to the backend
    // Done at the end - no need to wait for the connection in order to run the sketch
    this.pane.connect();
  }

  //#endregion

  //#region Validate store
  // If the user provides the same settings object in code, we should keep the session settings
  // As to preserve the changes made by the user in the session
  // If the user provides a new settings object in code, we should start afresh
  loadStoredSettings() {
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

  //#region Props
  updateProps(csProps: CanvasSketchProps, calculations = true) {
    this.csProps = csProps;
    Object.assign(this.props, {
      ...csProps, // First canvas-sketch props
      settings: this.settings, // Settings object - overwriting the canvas-sketch settings
      context: this.renderContext?.main, // Drawing context as the props context field - overwriting the canvas-sketch context
      ...(this.renderContext?.main ?? {}), // Deconstruct drawing context as well - for d2, gl, and p comfort
    });

    if (calculations) {
      const { width, height } = csProps;

      this.props.center = new Vector(width / 2, height / 2);
    }
  }

  firstProps(csProps: CanvasSketchProps) {
    this.csProps = csProps;
    Object.assign(this.props, {
      ...csProps, // First canvas-sketch props
      settings: this.settings, // Settings object - overwriting the canvas-sketch settings
    });
  }
  //#endregion

  //#region Attaching 3rd party libraries
  private async disposeAttachedLibs() {
    this._threeRenderer?.dispose();

    await this._toneContext?.close();
    this._toneContext?.dispose();
  }

  attach(...args: any[]) {
    const arg = args[0];

    if (arg.WebGLRenderer) return this.createThreeRenderer(arg);
    else if (arg.Context) return this.createToneContext(arg);
  }

  private _threeRenderer: WebGLRenderer;
  createThreeRenderer: ThreeRendererCtor = <T extends THREE>(three: T) => {
    const { props, renderContext } = this;
    const renderer = new three.WebGLRenderer({
      context: renderContext.main.gl,
    });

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

    // Dispose of third party libraries
    this.disposeAttachedLibs();

    // Dispose dynamic resources
    this.disposeDynamicResources();

    // Run life clean function if provided
    this.life?.callbacks?.clean?.(this.props);

    this.renderContext = null;
  }
  //#endregion

  //#region Create render function
  createRenderFunction(): SketchRender<TSettings, TPlugins, TResources> {
    return () => this.life.callbacks?.render(this.props);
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

  //#region Extensions (plugins, resources and effects)
  dynamicResourceInstances: Record<string, ResourceInstance[]> = {};
  extensions = {
    resources: {
      root: 'resources',
      factories: {},
      instances: {},
      dynamic: [] as ResourceInstance[],
    } as ExtensionSet<Resource, ResourceInstance, ResourceOptions>,
    plugins: {
      root: 'plugins',
      factories: {},
      instances: {},
    } as ExtensionSet<Plugin, PluginAPI, PluginOptions>,
    effects: {
      root: 'effects',
      factories: {},
      instances: {},
    } as ExtensionSet<Effect, EffectInstance, EffectOptions>,
  };

  private async createExtensionFactories<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(
    extensions: ExtensionSet<TFactory, TInstance, TOptions>,
    ctors: Record<string, Ctor<TFactory>>,
  ) {
    const factories: Record<string, TFactory> = {};

    if (ctors) {
      const settings = (this.settings[extensions.root] ??= {});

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
    settings?: Record<string, ExtensionOptions>,
    name?: string,
  ) {
    const factory = new ctor();

    // Assign user provided name
    if (name) factory.name = name;
    // Or assign the factory's name property - the default name - when creating a default factory
    else name = factory.name;

    // Get the options object from the settings
    // If it doesn't exist, create an empty object
    let options: ExtensionOptions;
    if (settings) {
      options = settings?.[name];
      if (!options) options = settings[name] = {};
    } else options = {};

    // Populate the options object with the defaults
    defaults(options, factory.defaults);

    // Assign the options object to the factory
    factory.options = options;

    if (factory.init) await factory.init(this.context);

    return factory;
  }

  private async createExtensionInstances<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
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
    const settings = this.settings[extensions.root] as Record<string, TOptions>;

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
        instance.options = options;
      }
    }

    return instances;
  }

  prepareExtensionsBindings<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(set: ExtensionSet<TFactory, TInstance, TOptions>) {
    const { factories } = set;
    let bindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(factories)) {
      if (instance.bindings)
        bindings.push(
          mapObject(instance.bindings, (key, value) => [
            `${set.root}.${name}.${key}`,
            value,
          ]), // Add the extension root to the path
        );
    }

    return bindings;
  }

  prepareAllExtensionsBindings() {
    const bindings: SketchPaneBindings[] = [];

    for (const set of Object.values(this.extensions)) {
      const setBindings = this.prepareExtensionsBindings(set);

      bindings.push(...setBindings);
    }

    return bindings;
  }

  didExtensionsStateBreak<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(
    extensions: ExtensionSet<TFactory, TInstance, TOptions>,
    change: SketchSettingsChange<TSettings>,
  ) {
    const { factories } = extensions;
    const predicate = matchFromArray(change.path, 'end');
    const root = extensions.root;

    for (const [name, factory] of Object.entries(factories)) {
      if (change.affected(`${root}.${name}`)) {
        // If the factories breaking property is null, everything breaks.
        // If it is an empty array, nothing breaks.
        if (!factory.breaking) return true;

        const breaking = factory.breaking as string[];

        if (breaking.map((path) => `${root}.${name}.${path}`).some(predicate))
          return true;
      }
    }

    return false;
  }

  didAnyExtensionsStateBreak(change: SketchSettingsChange<TSettings>) {
    return Object.values(this.extensions).some((set) =>
      this.didExtensionsStateBreak(set, change),
    );
  }
  //#endregion

  //#region Resources

  getResourcesAudioStream() {
    var audioContext = new AudioContext();
    var audioSources = [];
    var gainNode = audioContext.createGain();
    gainNode.connect(audioContext.destination);
    gainNode.gain.value = 0; // Not audible

    const audioResourceInstances = Object.values(
      this.getResourceInstancesByType<AudioResourceInstance>(AudioResource),
    );

    var audioTracksLength = 0;
    audioResourceInstances.forEach(function (instance) {
      audioTracksLength++;

      var audioSource = audioContext.createMediaStreamSource(
        instance.mediaStream,
      );
      audioSource.connect(gainNode);
      audioSources.push(audioSource);
    });

    if (!audioTracksLength) return null;

    const audioDestination = audioContext.createMediaStreamDestination();
    audioSources.forEach(function (audioSource) {
      audioSource.connect(audioDestination);
    });

    return audioDestination.stream;
  }

  async createResourceFactories() {
    await this.createExtensionFactories(
      this.extensions.resources,
      this.options.resources,
    );
  }

  async createResourceInstances(change?: SketchSettingsChange<TSettings>) {
    this.props.resources = (await this.createExtensionInstances(
      this.extensions.resources,
      (name) => !change || change.affected(`resources.${name}`),
    )) as any;
  }

  async startResourceInstances() {
    for (const instance of Object.values(this.extensions.resources.instances)) {
      const options = instance.options as ResourceOptions;

      if (options.autoStart) instance.start();
    }
  }

  getResourceInstancesByType<TResourceInstance extends ResourceInstance>(
    type: Ctor<Resource>,
  ) {
    return Object.fromEntries(
      Object.entries(this.extensions.resources.instances)
        .filter(([_, instance]) => instance.type === type)
        .map(([name, instance]) => [name, instance as TResourceInstance]),
    );
  }

  getResourceInstance<TResourceInstance extends ResourceInstance>(
    type: Ctor<Resource>,
    name?: string,
  ) {
    const instances = this.getResourceInstancesByType<TResourceInstance>(type);
    const entries = Object.entries(instances);

    if (!entries.length) return null;

    if (!name || !instances[name]) return entries[0][1];

    return instances[name];
  }

  getResourceNames<TResource extends Resource>(type: Ctor<TResource>) {
    const { factories } = this.extensions.resources;
    const entries = Object.entries(factories);
    const filterByType = entries.filter(
      ([_, instance]) => instance.constructor === type,
    );

    return filterByType.map(([name]) => name);
  }

  //#region Dynamic resources
  async createDynamicResource<TResource extends Resource>(
    type: Ctor<TResource>,
    options: InferResourceOptions<TResource>,
  ): Promise<InferResourceInstance<TResource>> {
    // Create a new resource factory
    const factory = new type();

    defaults(options, factory.defaults);

    // Assign the options
    factory.options = options;

    // Create a new resource instance
    const instance = await factory.createInstance(this.context);

    // Create resource array if it doesn't exist
    this.dynamicResourceInstances[factory.name] ??= [];

    // Assign the name
    const name = `dynamic_${factory.name}_${this.dynamicResourceInstances[factory.name].length}`;

    instance.name = name;

    this.dynamicResourceInstances[factory.name].push(instance);

    if (options.autoStart) instance.start();

    return instance;
  }

  disposeDynamicResources() {
    for (const instances of Object.values(this.dynamicResourceInstances)) {
      for (const instance of instances) {
        instance.dispose();
      }
    }

    this.dynamicResourceInstances = {};
  }
  //#endregion
  //#endregion

  //#region Plugins
  async createPluginFactories() {
    await this.createExtensionFactories(
      this.extensions.plugins,
      this.options.plugins,
    );
  }

  async createPluginInstances(change?: SketchSettingsChange<TSettings>) {
    const apis = await this.createExtensionInstances(
      this.extensions.plugins,
      (name, options) =>
        !change ||
        change.affected(`plugins.${name}`) ||
        change.affected(`resources.${options.resource}`),
      async (plugin) => {
        await this.resolvePluginResources(plugin);
      },
    );

    // Remove all plugin APIs from props - every single one
    for (const name in this.extensions.plugins.factories)
      delete this.props[name];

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
    const { factories, instances } = this.extensions.resources;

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
  //#endregion

  //#region Effects

  async createEffectFactories() {
    await this.createExtensionFactories(
      this.extensions.effects,
      this.options.effects,
    );
  }

  async createEffectInstances(change?: SketchSettingsChange<TSettings>) {
    await this.createExtensionInstances(
      this.extensions.effects,
      (name) => !change || change.affected(`effects.${name}`),
    );
  }

  applyEffects() {
    // Filter out the effects that are not enabled
    const effects = Object.values(this.extensions.effects.instances).filter(
      (instance) => instance.options.enable,
    );

    const { main, dom } = this.renderContext;

    // Create a draft context for each effect
    let target = this.createOffscreenRenderContext();
    let source = main;
    for (let i = 0; i < effects.length; i++) {
      const effect = effects[i];

      effect.apply(source, target);

      // Make the target the source for the next effect
      source = target;

      // If this is the last effect, break - no need to create a new offscreen canvas
      if (i === effects.length - 1) break;

      // Create a new target for the next effect
      target = this.createOffscreenRenderContext();
    }

    // Clear the dom canvas
    dom.d2.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
    // Draw the final result onto the dom canvas
    dom.d2.drawImage(source.canvas, 0, 0);
  }

  anyEffectsEnabled() {
    return Object.values(this.extensions.effects.instances).some(
      (instance) => instance.options.enable,
    );
  }
  //#endregion

  //#region Getters and setters
  prepareBindings() {
    return [
      ...this.prepareAllExtensionsBindings(),
      ...arrayOrObject(this.options?.bindings),
      DEFAULTS?.options?.bindings ?? [],
    ];
  }

  prepareIgnore() {
    return [
      ...(this.options.ignore ?? []),
      ...(DEFAULTS?.options?.ignore ?? []),
    ];
  }

  preparePaneOptions(): SketchPaneOptions<TSettings> {
    const { pane, ignore } = this.options;

    return {
      ...(DEFAULTS?.options?.pane ?? {}),
      ...(pane ?? {}),
      bindings: this.prepareBindings(),
      ignore: ignore ?? [],
    };
  }
  //#endregion

  //#region Canvas sketch settings
  prepareCanvasSketchSettings() {
    const settings = toCanvasSketchSettings(this.settings.general);

    const { p5 } = this.options;

    settings.p5 = (
      p5 ? (typeof p5 == 'boolean' ? { p5: _p5 } : { p5 }) : undefined
    ) as any;

    settings.frame = this.props.frame ?? 0;

    return settings;
  }
  //#endregion

  //#region Create render context
  createRenderContext() {
    const { p5, context, canvas } = this.csProps;

    return new RenderContext(canvas, context, p5);
  }

  createOffscreenRenderContext() {
    const { p5, width, height } = this.csProps;
    const { gl } = this.settings.general.render;
    const { canvas, context } = createOffscreenCanvas(width, height, {
      gl,
      willReadFrequently: true,
    });

    return new RenderContext(
      canvas,
      context,
      p5 ? p5.createGraphics(width, height, canvas as any) : undefined,
    );
  }
  //#endregion

  //#region Did state break
  didStateBreak(change: SketchSettingsChange<TSettings>) {
    if (!this.options.breaking || change.affected('general')) return true;
    if (this.didAnyExtensionsStateBreak(change)) return true;

    const breaking = this.options.breaking ?? [];
    if (!breaking.length) return false;

    const predicate = matchFromArray(change.path, 'end');

    if (breaking.some(predicate)) return true;
  }
  //#endregion
}
