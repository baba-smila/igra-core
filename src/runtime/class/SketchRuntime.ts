import { SketchPane } from '@igrajs/core/runtime/sketchpane/SketchPane.js';
import { SketchOptions } from '../types/SketchOptions.js';
import { SketchContext } from './SketchContext.js';
import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginsFromCtors,
} from '@igrajs/core/internal/types/plugins/Plugin.js';
import {
  InferResourceInstance,
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourcesFromCtors,
} from '@igrajs/core/resources/types/index.js';
import { SketchProps } from '../types/SketchProps.js';
import { SketchArg, SketchRender } from '../types/SketchLifeCallbacks.js';
import { CanvasSketchProps, getCanvasSketchProps, runCanvasSketch } from '../csketch/index.js';
import $ from 'jquery';
import { EventEmitter } from 'eventemitter3';
import { Path } from '@igrajs/core/types/utils.js';
import { HtmlDocumentEvent } from '@igrajs/core/dom.js';
import { THREE, TONE } from '../types/SketchLibs.js';
import _p5 from 'p5';
import { SketchLife } from './SketchLife.js';
import { Sketch } from '@igrajs/core/types/sketch/Sketch.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { mergeToOrigin } from '@igrajs/core/merge.js';
import { defaultTrue, getArray } from '@igrajs/core/misc.js';
import {
  InferResourceOptions,
  ResourceOptions,
} from '@igrajs/core/resources/types/ResourceOptions.js';
import { Ctor } from '@igrajs/core/types/Ctor.js';
import {
  ExtensionFactory,
  ExtensionInstance,
  ExtensionOptions,
  ExtensionSet,
} from '@igrajs/core/internal/types/extensions/index.js';
import {
  SketchSettings,
  SketchSettingsChange,
  SketchSettingsPaths,
  sketchSettingsToCsSettings,
  SYSTEM_ROOTS,
} from '@igrajs/core/types/index.js';
import { defaults } from '@igrajs/core/defaults.js';
import { PluginOptions } from '@igrajs/core/internal/types/plugins/PluginOptions.js';
import logger from '@igrajs/core/internal/logger.js';
import _ from 'lodash';
import { SketchStore } from './SketchStore.js';
import RecordRTC from 'recordrtc';
import { AudioResource, AudioResourceInstance } from '@igrajs/core/resources/index.js';
import { Vector } from '@igrajs/core/math/index.js';
import { Color } from '@igrajs/core/art/style/index.js';
import { SketchPaneOptions } from '@igrajs/core/runtime/sketchpane/index.js';
import { debounce } from 'ts-debounce';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';
import * as Three from 'three';
import * as Tone from 'tone';
import { CanvasSketchSettings } from '../csketch/index.js';
import { createSeededRandom } from '../seededRandom.js';
import { SettingsHistory } from '../settingsHistory.js';
import { PresetLibrary } from '../presetLibrary.js';
import { changedSettingsPaths, mergeSettings, replaceSettings } from '../settingsOperations.js';
import { videoMimeType, type VideoRecordingSettings } from '../videoRecording.js';
import { RuntimeDiagnostics } from '../diagnostics.js';

type SketchRuntimeEvents<TSettings extends SketchSettings> = {
  updateTriggered: (path?: Path<TSettings>) => void;
};

window['UPDATE_SKETCH_HMR'] = (settings, sketchArg) => {
  SketchRuntime.current?.updateSketchHMR(settings, sketchArg).catch((error) => {
    console.error('Failed to update sketch after HMR:', error);
  });
};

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
    SketchRuntime.current = this;
  }

  //#region Fields
  static current: SketchRuntime;
  settings: TSettings;
  name: string;
  options: SketchOptions<TSettings, TPlugins, TResources>;
  store: SketchStore<TSettings>;
  sketch: Sketch<TSettings>;
  props: SketchProps<TSettings, PluginsFromCtors<TPlugins>, ResourcesFromCtors<TResources>> =
    {} as any;

  csketch: {
    settings: CanvasSketchSettings;
    props: CanvasSketchProps;
  } = {
    settings: {} as CanvasSketchSettings,
    props: {} as CanvasSketchProps,
  };
  life: SketchLife<TSettings, TPlugins, TResources>;
  renderContext: RenderContext<HTMLCanvasElement>;
  sketchManager?: any;
  pane: SketchPane<TSettings>;
  paths: SketchPaths<TSettings>;
  history?: SettingsHistory;
  presets?: PresetLibrary;
  private historyStart?: TSettings;
  private originalSettings: TSettings;
  initialized = false;
  readonly diagnostics = new RuntimeDiagnostics();
  get diagnosticRenderer() {
    return this._libs.three ? 'Three.js / WebGL'
      : this.options.p5 ? 'p5.js'
      : this.settings.gl ? 'WebGL' : 'Canvas 2D';
  }
  // projection?: Projection;
  //#endregion

  //#region Events
  events = new EventEmitter<SketchRuntimeEvents<TSettings>>();
  //#endregion

  //#region Init
  async init() {
    this.context.ui.mount();

    // Load stored values before creating resources so factories use the active settings.
    this.loadStoredSettings();

    // Create resource factories
    await this.createExtensionFactories();

    this.initPaths();

    // Create resource instances
    await this.createResourceInstances();

    // Hide the loader
    this.context.ui.loader('hide');

    // Create plugin APIs
    await this.createPluginInstances();

    this.initializeSettingsActions();

    // Prepare the canvas-sketch settings and props
    this.csketch.settings = this.prepareCanvasSketchSettings();
    this.csketch.props = getCanvasSketchProps(this.csketch.settings);

    // Headless life initialization (pseudo canvas-sketch run)
    this.setFirstProps();

    // Initialize the sketch pane
    await this.createPane();

    // Subscribe to various events
    this.subscribeEvents();

    // Subscribe to Vite HMR
    // this.subscribeHMR();

    // Show the pane
    // ORDER MATTERS
    this.pane.show();

    // Start resource instances
    await this.startResourceInstances();
  }

  private initPaths() {
    this.paths = new SketchPaths<TSettings>();

    this.paths.merge(SketchSettingsPaths);
    this.paths.merge(...this.prepareAllExtensionsPaths());
    if (DEFAULTS?.options) this.paths.merge(DEFAULTS?.options);
    if (this.options) this.paths.merge(this.options);
  }

  async reinit(change: SketchSettingsChange<TSettings>) {
    // Create resource instances
    await this.createResourceInstances(change);

    // Create plugin APIs
    await this.createPluginInstances(change);

    await this.startResourceInstances();
  }
  //#endregion

  //#region Did state break
  /**
   * Live = a live change to the settings object - without breaking the state and causing a restart
   * For example: changing the background color or a variable in the settings object related to rendering (eg. amplitude, frequency, color, etc.)
   * Breaking = a change that breaks the state and causes a restart
   * For example: changing the source of an audio resource or a setting in a plugin that requires it to be recreated
   */

  private didChangeBreakState(change: SketchSettingsChange<TSettings>) {
    return !change || this.paths.isPathBreaking(change.path);
  }

  private initializeSettingsActions() {
    const original = _.cloneDeep(this.store.originalSettings);
    for (const set of Object.values(this.extensionSets)) {
      const root = ((original as Record<string, unknown>)[set.root] ??= {}) as Record<
        string,
        unknown
      >;
      for (const [name, factory] of Object.entries(set.factories)) {
        root[name] = defaults((root[name] ?? {}) as object, factory.defaults);
      }
    }
    this.originalSettings = original;
    const storage = {
      getItem: (key: string) => localStorage.getItem(`${location.pathname}|${key}`),
      setItem: (key: string, value: string) =>
        localStorage.setItem(`${location.pathname}|${key}`, value),
    };
    try {
      this.history = new SettingsHistory(this.name, original, storage);
      if (this.history.loadStatus === 'stale') {
        this.history.reset();
        this.context.ui.showMessage(
          'igra-stale-history',
          'Settings history was cleared because the original settings changed.',
          'warning',
        );
      }
    } catch (error) {
      console.error('Unable to initialize settings history:', error);
      this.context.ui.showMessage(
        'igra-history-error',
        `Settings history unavailable: ${error instanceof Error ? error.message : String(error)}`,
        'warning',
      );
    }
    try {
      this.presets = new PresetLibrary(this.name, original, this.options.presets ?? {}, storage);
      this.presets.list();
    } catch (error) {
      console.error('Unable to initialize presets:', error);
      this.presets = undefined;
      this.context.ui.showMessage(
        'igra-preset-error',
        `Presets unavailable: ${error instanceof Error ? error.message : String(error)}`,
        'warning',
      );
    }
  }

  getOriginalSettings(): TSettings {
    return _.cloneDeep(this.originalSettings);
  }

  requiresRestart(settings: object) {
    return changedSettingsPaths(this.settings, settings).some((path) =>
      this.paths.isPathBreaking(path),
    );
  }

  async applySettings(settings: object, record = true, forceRestart = false) {
    const restart = forceRestart || this.requiresRestart(settings);
    if (restart && (this.recording || this.stoppingRecording)) {
      throw new Error('Stop the recording before restarting the sketch');
    }
    if (record && this.history) this.history.record(this.settings, settings);
    replaceSettings(this.settings, settings as Record<string, unknown>);
    this.store.settings = this.settings;
    this.pane?.refresh();
    this.context.ui.refreshSettingsDialogs();
    if (restart) await this.restart(new SketchSettingsChange());
    else if (!this.settings.animate) this.csketch.props.render();
  }

  onSettingsChange(change: SketchSettingsChange<TSettings>) {
    if (this.didChangeBreakState(change) && this.stoppingRecording) {
      void this.stoppingRecording
        .then(() => this.onSettingsChange(change))
        .catch((error) => {
          console.error('Unable to stop recording:', error);
          this.context.ui.showMessage(
            'igra-recording-error',
            `Unable to stop recording: ${error instanceof Error ? error.message : String(error)}`,
            'error',
          );
        });
      return;
    }
    if (this.didChangeBreakState(change) && this.recording && !this.stoppingRecording) {
      const path = change.previousGroup?.path ?? change.path;
      const next = _.cloneDeep(_.get(this.settings, path));
      const previous = _.cloneDeep(
        change.previousGroup ? change.previousGroup.value : change.previous,
      );
      _.set(this.settings, path, _.cloneDeep(previous));
      this.pane?.refresh();
      this.context.ui.refreshSettingsDialogs();
      void this.context.ui
        .confirm('Stop and save the recording before restarting?', 'Recording in progress')
        .then(async (confirmed) => {
          if (!confirmed) return;
          if (!_.isEqual(_.get(this.settings, path), previous)) {
            this.context.ui.showMessage(
              'igra-settings-conflict',
              'The setting changed while confirmation was open. Apply it again after recording stops.',
              'warning',
            );
            return;
          }
          await this.stopVideo();
          if (!_.isEqual(_.get(this.settings, path), previous)) {
            this.context.ui.showMessage(
              'igra-settings-conflict',
              'The setting changed while recording stopped. Apply it again.',
              'warning',
            );
            return;
          }
          _.set(this.settings, path, next);
          this.pane?.refresh();
          this.context.ui.refreshSettingsDialogs();
          this.onSettingsChange(change);
        })
        .catch((error) => {
          console.error('Unable to stop recording:', error);
          this.context.ui.showMessage(
            'igra-recording-error',
            `Unable to stop recording: ${error instanceof Error ? error.message : String(error)}`,
            'error',
          );
        });
      return;
    }
    try {
      if (!this.historyStart) {
        this.historyStart = _.cloneDeep(this.settings);
        _.set(
          this.historyStart,
          change.previousGroup?.path ?? change.path,
          _.cloneDeep(change.previousGroup ? change.previousGroup.value : change.previous),
        );
      }
      if (change.last) {
        this.history?.record(this.historyStart, this.settings);
        this.historyStart = undefined;
      }
    } catch (error) {
      this.historyStart = undefined;
      console.error('Unable to record settings change:', error);
      this.context.ui.showMessage(
        'igra-history-error',
        `Settings change could not be saved to history: ${error instanceof Error ? error.message : String(error)}`,
        'warning',
      );
    }
    this.store.settings = this.settings;
    this.context.ui.refreshSettingsDialogs();
    if (this.didChangeBreakState(change)) this._debouncedRestart(change);
    else if (!this.settings.animate) this.csketch.props.render();
  }
  //#endregion

  //#region Runtime events
  private subscribeEvents() {
    // User triggered an update using the update() function
    // Meaning, he has changed the settings object in code and wants a reinitialization
    this.events.on('updateTriggered', (path) => {
      this.store.settings = this.settings;
      this.context.ui.refreshSettingsDialogs();
      void this._start(new SketchSettingsChange(path)).catch((error) => {
        console.error('Unable to update sketch:', error);
        this.context.ui.showMessage(
          'igra-update-error',
          `Unable to update sketch: ${error instanceof Error ? error.message : String(error)}`,
          'error',
        );
      });
    });

    // Subscribe to the pane's sketch change
    // Sketch changes include specific fields in the sketch's object - but not the settings
    this.pane.events.on('sketchChanged', (sketch) => {
      // Update the sketch in the store
      this.store.sketch = sketch;
    });

    // Subscribe to the pane's settings change event
    // This event is triggered when the settings change in the pane
    this.pane.events.on('settingsChanged', (change) => {
      this.onSettingsChange(change);
    });

    // Subscribe to the pane's settings reset callback
    // Meaning the user has clicked the reset button in the pane
    this.pane.events.on('restoreTriggered', () => {
      // Reset the settings to the original settings
      mergeToOrigin(this.settings, this.store.originalSettings);
      this.context.ui.refreshSettingsDialogs();
      // Restart the sketch after resetting the settings
      this._start(new SketchSettingsChange());
    });

    // Subscribe to the pane's settings restart callback
    // Meaning the user has clicked the restart button in the pane
    this.pane.events.on('restartTriggered', () => {
      // A change that affects everything will necessarily force a restart
      this._start(new SketchSettingsChange());
    });

    // Subscribe to the projection system changes
    // runtime.projection?.onChanged.subscribe(() => {
    //   store.settings = settings;
    //   run(false);
    // });
  }
  //#endregion

  //#region HMR
  private async evaluateModule(code: string) {
    const blob = new Blob([code], {
      type: 'text/javascript',
    });

    const url = URL.createObjectURL(blob);

    try {
      return await import(/* @vite-ignore */ url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async updateSketchHMR(
    settings: TSettings,
    sketchArg: SketchArg<TSettings, TPlugins, TResources>,
  ) {
    // TODO: Implement code settings hmr replacement

    await this.life.updateSketchArg(sketchArg);
  }

  yog() {}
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
    // Download the image
    return this.renderContext.downloadAsImage('png', 1, this.exportFilename);
  }
  //#endregion

  //#region Export video
  private _recorder: RecordRTC;
  private recordingStream?: MediaStream;
  private recordingAudioContext?: AudioContext;
  private recordingType?: string;
  private stoppingRecording?: Promise<void>;

  get recording() {
    return !!this._recorder;
  }

  toggleVideo() {
    if (this._recorder) return this.stopVideo();
    this.startVideo();
  }

  startVideo(type = this.settings.export.video.type, includeAudio = true, options?: VideoRecordingSettings) {
    if (this._recorder || this.stoppingRecording) throw new Error('Recording is already active');

    const { fps: animationFps } = this.settings.animation;
    const { fps, videoMBitsPerSecond, audioKBitsPerSecond, sampleRate } =
      options ?? this.settings.export.video;
    if (type !== 'webm' && type !== 'mp4') throw new Error(`Unknown video format: ${type}`);
    const mimeType = options ? videoMimeType(type, options.codec) : `video/${type}`;
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported(mimeType)) {
      throw new Error(`Video format or codec is not supported by this browser: ${mimeType}`);
    }

    const stream = this.createMediaStream(includeAudio, fps || animationFps || 60, sampleRate);
    try {
      const recorder = new RecordRTC(stream, {
        type: 'video',
        // RecordRTC accepts MediaRecorder MIME types beyond those listed in its typings.
        mimeType: mimeType as RecordRTC.Options['mimeType'],
        frameRate: fps || animationFps || 60,
        audioBitsPerSecond: audioKBitsPerSecond * 1000,
        videoBitsPerSecond: videoMBitsPerSecond * 1000 * 1000,
        sampleRate,
        desiredSampRate: sampleRate,
      });
      recorder.startRecording();
      if (options) {
        const internal = recorder.getInternalRecorder();
        if (!('getInternalRecorder' in internal) || typeof internal.getInternalRecorder !== 'function') {
          recorder.destroy();
          throw new Error('The video recorder cannot verify the selected codec');
        }
        const nativeRecorder: unknown = internal.getInternalRecorder();
        if (!(nativeRecorder instanceof MediaRecorder) ||
            nativeRecorder.mimeType.toLowerCase() !== mimeType.toLowerCase()) {
          recorder.destroy();
          throw new Error(`The browser could not start recording with ${mimeType}`);
        }
      }
      this.recordingStream = stream;
      this.recordingType = type;
      this._recorder = recorder;
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      if (this.recordingAudioContext) void this.recordingAudioContext.close();
      this.recordingAudioContext = undefined;
      throw error;
    }
  }

  createMediaStream(includeAudio = true, fps?: number, sampleRate?: number) {
    const stream = this.renderContext.canvas.captureStream(fps);
    try {
      const audioStream = includeAudio ? this.getResourcesAudioStream(sampleRate) : undefined;
      for (const track of audioStream?.getAudioTracks() ?? []) stream.addTrack(track);
      return stream;
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      if (this.recordingAudioContext) void this.recordingAudioContext.close();
      this.recordingAudioContext = undefined;
      throw error;
    }
  }

  stopVideo(): Promise<void> {
    if (this.stoppingRecording) return this.stoppingRecording;
    const recorder = this._recorder;
    if (!recorder) throw new Error('No video recording is active');
    const stream = this.recordingStream;
    const type = this.recordingType;
    this.stoppingRecording = new Promise<void>((resolve, reject) => {
      try {
        recorder.stopRecording(() => {
          try {
            recorder.save(`${this.exportFilename}.${type}`);
            resolve();
          } catch (error) {
            reject(error);
          } finally {
            stream?.getTracks().forEach((track) => track.stop());
            if (this.recordingAudioContext) void this.recordingAudioContext.close();
            this.recordingAudioContext = undefined;
            this._recorder = null;
            this.recordingStream = undefined;
            this.recordingType = undefined;
          }
        });
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (this.recordingAudioContext) void this.recordingAudioContext.close();
        this.recordingAudioContext = undefined;
        this._recorder = null;
        this.recordingStream = undefined;
        this.recordingType = undefined;
        reject(error);
      }
    }).finally(() => {
      this.stoppingRecording = undefined;
    });
    return this.stoppingRecording;
  }
  //#endregion

  //#endregion

  //#region Create panes
  private async createPane() {
    this.pane = new SketchPane(this.preparePaneOptions(), this.settings);

    this.pane.init();
  }
  //#endregion

  //#region Start and restart the runtimes
  private _debouncedRestart = debounce(
    (change?: SketchSettingsChange<TSettings>) =>
      this.restart(change).catch((error) => {
        console.error('Unable to restart sketch:', error);
        this.context.ui.showMessage(
          'igra-restart-error',
          `Unable to restart sketch: ${error instanceof Error ? error.message : String(error)}`,
          'error',
        );
      }),
    100,
  );
  start() {
    return this._start();
  }
  async restart(change?: SketchSettingsChange<TSettings>) {
    const wasPlaying = this.sketchManager?.props?.playing;
    const wasAnimated = this.sketchManager?.settings?.animate;
    await this._start(change);
    if (wasAnimated && wasPlaying === false && this.settings.animate) this.sketchManager?.pause();
  }
  restartAll() {
    return this.restart(new SketchSettingsChange());
  }
  private async _start(change?: SketchSettingsChange<TSettings>) {
    if (this.recording || this.stoppingRecording) {
      throw new Error('Stop the recording before restarting the sketch');
    }
    this.diagnostics.resetMetrics();
    // If the mapping settings have changed, refresh the mapping
    // if (change.affected('mapping')) this.projection?.refresh();

    // Create resources and plugins if necessary
    if (change) await this.reinit(change);

    // Clean up previous sketch
    if (this.sketchManager) this.disposeCurrent();

    this.props.random = createSeededRandom(this.settings.seed ?? '0');

    // Run canvas sketch and assign the sketch manager to the context
    this.sketchManager = await runCanvasSketch(async (csProps: CanvasSketchProps) => {
      this.csketch.props = csProps;
      this.setFirstProps();
      this.renderContext = this.createRenderContext();

      // Update props, after the creation of the render contexts
      this.updateProps(csProps);

      // Initialize projection mapping
      // this.projection.init(renderContext);

      // Initialize the sketch life object
      // This is called here to allow the props object to be populated by canvas-sketch
      // The life function is called with the props object
      await this.life.init();

      // Create render function
      // Either a simple render or a projection enabled render will be returned
      const render = this.createRenderFunction();

      return {
        resize: (csProps: CanvasSketchProps) => {
          // If the dimensions are the same, do nothing
          const { width, height } = csProps;

          if (this.props.width === width && this.props.height === height) return;

          // Update the props object
          this.updateProps(csProps);

          // Call the resize function if provided
          if (this.life.callbacks?.resize) this.life.callbacks.resize(this.props);
        },
        render: (csProps: CanvasSketchProps) => {
          const started = performance.now();
          const continuous = !!this.settings.animate && csProps.playing && !document.hidden;
          try {
            this.updateProps(csProps, false);

            if (this.settings.background)
              this.renderContext.setBackground(Color.resolve(this.settings.background));

            this._varWatch = {}; // Reset the variable watch object
            render(this.props);
            this.renderVarWatch();
          } catch (error) {
            this.diagnostics.error('render', error);
            throw error;
          } finally {
            this.diagnostics.record(started, performance.now(), continuous);
          }
        },
        begin: (csProps: CanvasSketchProps) => {
          this.updateProps(csProps, false);

          this.life.callbacks?.begin?.(this.props);
        },
        end: (csProps: CanvasSketchProps) => {
          this.updateProps(csProps, false);

          this.life.callbacks?.end?.(this.props);
        },
      };
    }, this.prepareCanvasSketchSettings());

    this.sketchManager.onTimingBoundary = this.diagnostics.breakInterval;
    document.addEventListener('visibilitychange', this.diagnostics.breakInterval);
    this.initialized = true;

    // Initialize or reinitialize the runtime
    // this.context.ui.update();
  }

  //#region Validate store
  // If the user provides the same settings object in code, we should keep the session settings
  // As to preserve the changes made by the user in the session
  // If the user provides a new settings object in code, we should start afresh
  loadStoredSettings() {
    // Original settings - the settings provided by the user in their code
    const originalSettings = this.store.originalSettings;
    // Check if there are any stored original settings and if they are loyal to the provided settings
    const loyal = !!originalSettings && _.isEqual(this.settings, originalSettings);

    if (loyal) {
      // If the settings are loyal, we should merge the session settings with the provided settings
      if (this.store.settings) {
        replaceSettings(this.settings, mergeSettings(this.settings, this.store.settings));
      }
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
    this.csketch.props = csProps;
    Object.assign(this.props, {
      ...csProps, // First canvas-sketch props
      settings: this.settings, // Settings object - overwriting the canvas-sketch settings
      context: this.renderContext, // Drawing context as the props context field - overwriting the canvas-sketch context
      ...(this.renderContext ?? {}), // Deconstruct render context as well - for d2, gl, and p comfort
    });

    if (calculations) {
      const { width, height } = csProps;

      this.props.center = new Vector(width / 2, height / 2);
      this.props.ratio = width / height; // Ratio of the canvas (width / height)
      this.props.area = width * height; // Size of the canvas (width * height)
    }
  }

  setFirstProps() {
    Object.assign(this.props, this.csketch.props);

    this.props.settings = this.settings;
    this.props.watch = this.watchVar.bind(this);
  }
  //#endregion

  //#region Variable watch
  private _varWatch: Record<string, any> = {};

  private watchVar(...args: any[]) {
    if (args.length === 2) {
      // Single variable watch
      const [name, variable] = args;
      this._varWatch[name] = variable;
    } else if (args.length === 1 && typeof args[0] === 'object') {
      // Multiple variables watch
      const vars = args[0];
      for (const [name, variable] of Object.entries(vars)) {
        this._varWatch[name] = variable;
      }
    }
  }

  private renderVarWatch() {
    const element = $('#var-watch');

    if (Object.entries(this._varWatch).length === 0) element.hide();
    else element.show();

    element.empty();
    for (const [name, variable] of Object.entries(this._varWatch)) {
      let value = variable;
      // if value is number, show only 4 decimals
      if (typeof value === 'number') {
        value = value.toFixed(4);
      } else if (value instanceof Vector) {
        value = `${value.x.toFixed(4)}, ${value.y.toFixed(4)}`;
      } else if (Array.isArray(value)) {
        value = getArray(value)
          .map((v) => v.toFixed(4))
          .join(', ');
      }
      const div = $(`<div><div>${name}</div><div>${value}</div></div>`);
      element.append(div);
    }
  }
  //#endregion

  //#region Attaching 3rd party libraries
  // CONSIDER: Unifying attach function
  private _libs: {
    three?: Three.WebGLRenderer;
    // pixi?: Pixi.Renderer;
    tone?: Tone.Context;
  } = {};

  async attachThree(lib?: THREE, renderContext?: RenderContext) {
    this._libs.three?.dispose();
    renderContext ??= this.renderContext;

    return (this._libs.three = await renderContext.attachThree(lib));
  }

  // async attachPixi(lib: PIXI, renderContext?: RenderContext) {
  //   this._libs.pixi?.destroy({
  //     removeView: false,
  //   });
  //   renderContext ??= this.renderContext;
  //   lib ??= Pixi;

  //   return (this._libs.pixi = await renderContext.attachPixi(lib));
  // }

  async attachTone(lib: TONE, renderContext?: RenderContext) {
    await this._libs.tone?.close();
    this._libs.tone?.dispose();
    renderContext ??= this.renderContext;
    lib ??= Tone;

    return (this._libs.tone = await renderContext.attachTone(lib));
  }
  //#endregion

  //#region Document events
  subscribeDocEvent<TEvent extends Event>(event: HtmlDocumentEvent, callback: (e: TEvent) => void) {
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
  private disposeCurrent() {
    document.removeEventListener('visibilitychange', this.diagnostics.breakInterval);
    this.sketchManager?.unload();
    this.sketchManager?.unmount();
    this.sketchManager?.destroy();

    // Unsubscribe from document events
    this.unsubscribeDocEvents();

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
  }
  //#endregion

  //#region Extensions (plugins, resources and effects)
  dynamicResourceInstances: Record<string, ResourceInstance[]> = {};
  extensionSets = {
    resources: {
      root: 'resources',
      factories: {},
      instances: {},
      paths: {},
      dynamic: [] as ResourceInstance[],
    } as ExtensionSet<Resource, ResourceInstance, ResourceOptions>,
    plugins: {
      root: 'plugins',
      factories: {},
      instances: {},
      paths: {},
    } as ExtensionSet<Plugin, PluginAPI, PluginOptions>,
  };

  private async createExtensionFactories() {
    for (const set of Object.values(this.extensionSets)) {
      await this.createExtensionSetFactories(set, this.options[set.root]);
    }
  }

  private async createExtensionSetFactories<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(set: ExtensionSet<TFactory, TInstance, TOptions>, ctors: Record<string, Ctor<TFactory>>) {
    const factories: Record<string, TFactory> = {};

    if (ctors) {
      const settings = ((this.settings[set.root] as any) ??= {});

      // Instantiate resource factories
      for (const name in ctors) {
        const ctor = ctors[name] as Ctor<TFactory>;
        factories[name] = await this.createExtensionFactory(ctor, settings, name);
      }
    }

    set.factories = factories;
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

    const kind = factory instanceof Resource ? 'resources' : 'plugins';
    this.diagnostics.setExtension(kind, name, 'Initializing');
    try {
      if (factory.init) await factory.init(this.context);
    } catch (error) {
      this.diagnostics.setExtension(kind, name, 'Failed');
      this.diagnostics.error(`${kind}.${name}`, error);
      throw error;
    }

    return factory;
  }

  private async createExtensionSetInstances<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(
    set: ExtensionSet<TFactory, TInstance, TOptions>,
    change?: SketchSettingsChange<TSettings>,
    shouldCreate?: (name: string, options: TOptions) => boolean,
    preCreate?: (factory: TFactory, name: string, options: TOptions) => Promise<void>,
  ) {
    const { factories, instances, paths } = set;
    const settings = this.settings[set.root] as Record<string, TOptions>;

    for (const name in factories) {
      const factory = factories[name];
      const options = settings[name] as TOptions;

      const path = change?.path;
      const extensionPaths = paths[name];
      const extensionPath = `${set.root}.${name}`;
      const changedExtension =
        !change ||
        !path ||
        (extensionPaths
          ? extensionPaths.isPathBreaking(path)
          : path === extensionPath || path.startsWith(`${extensionPath}.`));

      if (changedExtension || shouldCreate?.(name, options)) {
        let instance = instances[name];

        // Dispose the previous instance if it exists
        if (instance) {
          await instance.dispose();
          delete instances[name];
        }

        const kind = set.root === 'resources' ? 'resources' : 'plugins';
        if (!defaultTrue(options.enable)) {
          this.diagnostics.setExtension(kind, name, 'Disabled');
          continue;
        }

        this.diagnostics.setExtension(kind, name, 'Initializing');
        try {
          if (preCreate) await preCreate(factory, name, options);
          instance = instances[name] = await factory.createInstance(this.context);
          instance.name = name;
          instance.options = options;
          this.diagnostics.setExtension(kind, name, 'Ready');
        } catch (error) {
          this.diagnostics.setExtension(kind, name, 'Failed');
          this.diagnostics.error(`${kind}.${name}`, error);
          throw error;
        }
      }
    }

    return instances;
  }

  private prepareExtensionSetPaths<
    TFactory extends ExtensionFactory<TInstance, TOptions>,
    TInstance extends ExtensionInstance<TOptions>,
    TOptions extends ExtensionOptions,
  >(set: ExtensionSet<TFactory, TInstance, TOptions>) {
    const paths: SketchPaths[] = [];

    for (const [name, factory] of Object.entries(set.factories)) {
      if (factory.paths) {
        set.paths[name] = new SketchPaths(factory.paths, `${set.root}.${name}`);
        paths.push(set.paths[name]);
      }
    }

    return paths;
  }

  private prepareAllExtensionsPaths() {
    const paths: SketchPaths[] = [];

    for (const set of Object.values(this.extensionSets)) {
      const setBindings = this.prepareExtensionSetPaths(set);

      paths.push(...setBindings);
    }

    return paths;
  }
  //#endregion

  //#region Resources
  private async createResourceInstances(change?: SketchSettingsChange<TSettings>) {
    this.props.resources = (await this.createExtensionSetInstances(
      this.extensionSets.resources,
      change,
    )) as any;
  }

  private async startResourceInstances() {
    for (const instance of Object.values(this.extensionSets.resources.instances)) {
      const options = instance.options as ResourceOptions;

      if (options?.autoStart) {
        try {
          await instance.start?.();
        } catch (error) {
          this.diagnostics.setExtension('resources', instance.name, 'Failed');
          this.diagnostics.error(`resources.${instance.name}`, error);
          throw error;
        }
      }
    }
  }

  private getResourcesAudioStream(sampleRate?: number) {
    const audioResourceInstances = Object.values(
      this.getResourceInstancesByType<AudioResourceInstance>(AudioResource),
    ).filter((instance) => instance.mediaStream?.getAudioTracks().length);
    if (!audioResourceInstances.length) {
      this.context.ui.showMessage(
        'igra-recording-audio',
        'No audio resource is available; recording video without audio.',
        'warning',
      );
      return null;
    }
    const audioContext = new AudioContext(sampleRate ? { sampleRate } : undefined);
    this.recordingAudioContext = audioContext;
    const audioDestination = audioContext.createMediaStreamDestination();
    for (const instance of audioResourceInstances) {
      audioContext.createMediaStreamSource(instance.mediaStream).connect(audioDestination);
    }
    return audioDestination.stream;
  }

  getResourceInstancesByType<TResourceInstance extends ResourceInstance>(type: Ctor<Resource>) {
    return Object.fromEntries(
      Object.entries(this.extensionSets.resources.instances)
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
    const { factories } = this.extensionSets.resources;
    const entries = Object.entries(factories);
    const filterByType = entries.filter(([_, instance]) => instance.constructor === type);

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

    if (options.autoStart) await instance.start?.();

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

  private async createPluginInstances(change?: SketchSettingsChange<TSettings>) {
    const resourcesPaths = this.extensionSets.resources.paths;
    const apis = await this.createExtensionSetInstances(
      this.extensionSets.plugins,
      change,
      (_, options) => resourcesPaths[options.resource]?.isPathBreaking(change.path),
      async (plugin) => {
        await this.resolvePluginResources(plugin);
      },
    );

    // Remove all plugin APIs from props - every single one
    for (const name in this.extensionSets.plugins.factories) delete this.props[name];

    // Update the props object with the final APIs
    mergeToOrigin(this.props, apis as any);
  }

  private async resolvePluginResources(plugin: Plugin) {
    for (const type of getArray(plugin.resourceType)) {
      let instance = this.getResourceInstance(type, plugin.options.resource);

      if (!instance) instance = await this.createDefaultResource(type);

      plugin.options.resource = instance.name;
    }
  }

  private async createDefaultResource(type: Ctor<Resource>) {
    const { factories, instances } = this.extensionSets.resources;

    // Create a new resource factory
    const factory = await this.createExtensionFactory(type, this.settings.resources);
    factories[factory.name] = factory;

    // Create a new resource instance
    try {
      const instance = await factory.createInstance(this.context);

      // Assign the default name to the instance - factory's name property
      instance.name = factory.name;
      instances[factory.name] = instance;
      this.diagnostics.setExtension('resources', factory.name, 'Ready');

      logger.info(
        `Resource of type ${type.name} was created automatically for plugin ${factory.name}, because none was configured.`,
      );

      return instance;
    } catch (error) {
      this.diagnostics.setExtension('resources', factory.name, 'Failed');
      this.diagnostics.error(`resources.${factory.name}`, error);
      throw error;
    }
  }
  //#endregion

  //#region Prepare options

  private preparePaneOptions(): SketchPaneOptions<TSettings> {
    const { pane } = this.options;

    return {
      ...(DEFAULTS?.options?.pane ?? {}),
      ...(pane ?? {}),
      ...this.paths,
      exclude: SYSTEM_ROOTS,
    };
  }
  //#endregion

  //#region Canvas sketch settings
  prepareCanvasSketchSettings() {
    const settings = sketchSettingsToCsSettings(this.settings);

    const { p5 } = this.options;

    settings.p5 = (p5 ? (typeof p5 == 'boolean' ? { p5: _p5 } : { p5 }) : undefined) as any;

    settings.frame = this.props.frame ?? 0;

    return settings;
  }
  //#endregion

  //#region Create render context
  private createRenderContext() {
    const { p5, context, canvas } = this.csketch.props;

    return new RenderContext(canvas, context, {
      p5,
    });
  }

  createOffscreenRenderContext() {
    const { p5, width, height } = this.csketch.props;
    const { gl } = this.settings;
    const context = RenderContext.createOffscreen(width, height, {
      gl,
      willReadFrequently: true,
      p5,
    });

    return context;
  }
  //#endregion
}
