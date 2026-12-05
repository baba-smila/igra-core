import { createApp, shallowReactive } from 'vue';
import _ from 'lodash';
import type { App } from 'vue';
import { Shell } from './vue/index.js';
import './scss/index.scss';
import type { MessageType, ShellState } from './UI.types.js';
import type { ActionId } from './actions.js';
import type { PresetLibrary } from '../presetLibrary.js';
import type { SettingsHistory } from '../settingsHistory.js';
import { createSettingsDocument, parseSettingsDocument } from '../settingsDocument.js';
import { mergeSettings, settingsDifference } from '../settingsOperations.js';
import type { SketchSettings } from '@igrajs/core/types/sketch/SketchSettings.js';
import { selectFile, selectSaveDestination, saveBlob } from './fileActions.js';
import { encodeImage } from './imageExport.js';
import type { ImageType } from '@igrajs/core/types/ImageType.js';
import { createSketchDialogs } from './dialogs/SketchDialogs.js';
import type { SketchPane } from '../sketchpane/SketchPane.js';
import { globalPaths } from '../bindingPaths.js';
import { SketchPaths } from '../../types/sketch/SketchPaths.js';
import { ctrlActions, ctrlShiftActions, exportActions } from './shortcuts.js';
import { createActionDialogs } from './dialogs/ActionDialog.js';
import type { ActionDialogOptions } from './dialogs/ActionDialog.js';
import { createVideoExportDialog } from './dialogs/VideoExportDialog.js';
import { supportedVideoCodecs, videoFormats, type VideoRecordingSettings } from '../videoRecording.js';
import { RuntimeDiagnostics } from '../diagnostics.js';
import type { DiagnosticSnapshot } from './diagnosticsReport.js';
import { createDiagnosticsDialog } from './dialogs/DiagnosticsDialog.js';
import { PACKAGE } from '../../const.js';
import { fpsHistory } from './fpsHistory.js';

interface UIContext {
  settings: SketchSettings;
  serializeSvg?: () => string;
  captureSvgFrame?: () => string;
  runtime: {
    initialized: boolean;
    props: { width?: number; height?: number; canvas?: HTMLCanvasElement; frame?: number; pixelRatio?: number };
    diagnostics?: RuntimeDiagnostics;
    diagnosticRenderer?: string;
    csketch?: { props: { units?: string; pixelRatio?: number } };
    pane?: SketchPane;
    paths?: SketchPaths;
    restart: () => Promise<void>;
    restartAll?: () => Promise<void>;
    exportImage: () => void | Promise<void>;
    sketchManager?: { props: { playing: boolean }; togglePlay(): void };
    recording?: boolean;
    startVideo?: (type?: 'webm' | 'mp4', includeAudio?: boolean, options?: VideoRecordingSettings) => void;
    stopVideo?: () => Promise<void>;
    history?: SettingsHistory;
    presets?: PresetLibrary;
    getOriginalSettings?: () => Record<string, unknown>;
    applySettings?: (settings: object, record?: boolean, forceRestart?: boolean) => Promise<void>;
    requiresRestart?: (settings: object) => boolean;
  };
}

let activeUI: UI | undefined;

export class UI {
  constructor(public context: UIContext) {}

  refreshSettingsDialogs() {
    this.dialogs?.rebuild();
  }

  private app?: App;
  private container?: HTMLElement;
  private ownsContainer = false;
  private refreshTimer?: ReturnType<typeof setInterval>;
  private unsubscribeMessages?: () => void;
  private dialogs?: ReturnType<typeof createSketchDialogs>;
  private actionDialogs?: ReturnType<typeof createActionDialogs>;
  private videoDialog?: ReturnType<typeof createVideoExportDialog>;
  private diagnosticsDialog?: ReturnType<typeof createDiagnosticsDialog>;
  private readonly fallbackDiagnostics = new RuntimeDiagnostics();
  private requestDialog(options: ActionDialogOptions) {
    this.actionDialogs ??= createActionDialogs();
    return this.actionDialogs.request(options);
  }

  async confirm(message: string, title = 'Confirm') {
    return (await this.requestDialog({ title, message, confirmLabel: 'Continue' })) !== null;
  }

  private prompt(
    title: string,
    message: string,
    label: string,
    value: string,
    choices?: readonly string[],
  ) {
    return this.requestDialog({ title, message, input: { label, value, choices } });
  }
  private readonly state = shallowReactive<ShellState>({
    name: '',
    width: 0,
    height: 0,
    ready: false,
    busy: false,
    failed: false,
    animated: false,
    settingsOpen: false,
    hasSettings: false,
    messages: [],
    playing: false,
    recording: false,
    presets: [],
    canUndo: false,
    canRedo: false,
    fps: null,
    fpsHistory: [],
    targetFps: null,
  });
  private sequence = false;
  private sequenceTimer?: ReturnType<typeof setTimeout>;

  mount(containerId = 'igra-ui') {
    if (this.app) return;
    activeUI?.dispose();
    activeUI = this;

    this.container = document.getElementById(containerId) ?? document.createElement('div');
    this.ownsContainer = !this.container.isConnected;
    if (this.ownsContainer) {
      this.container.id = containerId;
      document.body.appendChild(this.container);
    }

    this.refresh();
    this.app = createApp(Shell, {
      state: this.state,
      restart: () => this.runAction('Restart', () => this.context.runtime.restart()),
      exportImage: () => this.runAction('Export image', () => this.context.runtime.exportImage()),
      toggleSettings: () => this.toggleSettings(),
      dismissMessage: (id: string) => this.hideMessage(id),
      action: (id: ActionId) => this.dispatch(id),
    });
    this.app.mount(this.container);
    this.unsubscribeMessages = window.igraMessages?.subscribe((messages) => {
      this.state.messages = messages;
    });
    this.refreshTimer = setInterval(() => this.refresh(), 250);
    window.addEventListener('beforeunload', this.dispose);
    window.addEventListener('keydown', this.onKeydown, true);
    window.addEventListener('blur', this.cancelSequence);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('error', this.onBrowserError);
    window.addEventListener('unhandledrejection', this.onUnhandledRejection);
  }

  dispose = () => {
    clearInterval(this.refreshTimer);
    this.app?.unmount();
    this.app = undefined;
    this.unsubscribeMessages?.();
    this.unsubscribeMessages = undefined;
    this.dialogs?.dispose();
    this.dialogs = undefined;
    this.actionDialogs?.dispose();
    this.actionDialogs = undefined;
    this.videoDialog?.dispose();
    this.videoDialog = undefined;
    this.diagnosticsDialog?.dispose();
    this.diagnosticsDialog = undefined;
    if (this.ownsContainer) this.container?.remove();
    this.container = undefined;
    window.removeEventListener('beforeunload', this.dispose);
    window.removeEventListener('keydown', this.onKeydown, true);
    window.removeEventListener('blur', this.cancelSequence);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('error', this.onBrowserError);
    window.removeEventListener('unhandledrejection', this.onUnhandledRejection);
    this.cancelSequence();
    if (activeUI === this) activeUI = undefined;
  };

  private refresh() {
    const { runtime, settings } = this.context;
    const panes = runtime.pane?.panes ?? [];
    this.state.name = settings.name || 'Untitled sketch';
    this.state.width = Math.round(runtime.props.width ?? 0);
    this.state.height = Math.round(runtime.props.height ?? 0);
    const running = !!settings.animate && !!runtime.sketchManager?.props.playing && !document.hidden;
    const now = performance.now();
    const metrics = runtime.diagnostics?.snapshot(now, settings.animation?.fps, running);
    this.state.fps = metrics?.fps ?? null;
    this.state.fpsHistory = fpsHistory(metrics?.samples ?? [], now, running);
    this.state.targetFps = settings.animation?.fps && settings.animation.fps > 0 ? settings.animation.fps : null;
    this.state.ready = runtime.initialized;
    this.state.animated = !!settings.animate;
    this.state.playing = !!runtime.sketchManager?.props.playing;
    this.state.recording = !!runtime.recording;
    this.state.canUndo = !!runtime.history?.undoCount;
    this.state.canRedo = !!runtime.history?.redoCount;
    if (runtime.presets) {
      try {
        this.state.presets = Object.keys(runtime.presets.list());
      } catch (error) {
        console.error('Unable to load presets:', error);
        this.showMessage(
          'igra-preset-error',
          `Unable to load presets: ${error instanceof Error ? error.message : String(error)}`,
          'error',
        );
        this.state.presets = [];
      }
    }
    this.state.hasSettings = panes.length > 0;
    this.state.settingsOpen = panes.some((pane) =>
      pane.element.parentElement?.classList.contains('expanded'),
    );
  }

  private get diagnostics() {
    return this.context.runtime.diagnostics ?? this.fallbackDiagnostics;
  }

  private diagnosticSnapshot = (): DiagnosticSnapshot => {
    const { runtime, settings } = this.context;
    const state = this.state.failed ? 'Failed' : !runtime.initialized ? 'Starting'
      : document.hidden ? 'Background' : !settings.animate ? 'Still'
      : runtime.sketchManager?.props.playing ? 'Running' : 'Paused';
    const targetFps = settings.animation?.fps && settings.animation.fps > 0
      ? settings.animation.fps : null;
    return {
      sampledAt: new Date().toISOString(),
      version: PACKAGE.version,
      name: settings.name || 'Untitled sketch',
      seed: String(settings.seed ?? ''),
      state,
      renderer: runtime.diagnosticRenderer ?? (settings.gl ? 'WebGL' : 'Canvas 2D'),
      width: runtime.props.width ?? 0,
      height: runtime.props.height ?? 0,
      units: runtime.csketch?.props.units ?? settings.dimensions?.units ?? 'px',
      backingWidth: runtime.props.canvas?.width ?? 0,
      backingHeight: runtime.props.canvas?.height ?? 0,
      pixelRatio: runtime.csketch?.props.pixelRatio ?? runtime.props.pixelRatio ?? settings.dimensions?.pixelRatio ?? null,
      targetFps,
      recording: !!runtime.recording,
      metrics: this.diagnostics.snapshot(performance.now(), targetFps ?? undefined, state === 'Running'),
      extensions: [...this.diagnostics.extensions.values()].map((extension) => ({ ...extension })),
      errors: this.diagnostics.errors.map((error) => ({ ...error })),
    };
  };

  private onVisibilityChange = () => {
    this.refresh();
  };

  private captureError(source: string, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const last = this.diagnostics.errors.at(-1);
    if (last?.message === message && Date.now() - Date.parse(last.at) < 1000) return;
    this.diagnostics.error(source, error);
  }

  private onBrowserError = (event: ErrorEvent) => {
    this.captureError('browser', event.error ?? event.message);
  };

  private onUnhandledRejection = (event: PromiseRejectionEvent) => {
    this.captureError('browser', event.reason);
  };

  private dispatch(id: ActionId) {
    void this.runAction(id, () => this.performAction(id));
  }

  private async prepareRestart() {
    const runtime = this.context.runtime;
    if (!runtime.recording) return true;
    if (
      !(await this.confirm(
        'Stop and save the recording before restarting?',
        'Recording in progress',
      ))
    )
      return false;
    if (!runtime.stopVideo) throw new Error('Recording controls are unavailable');
    await runtime.stopVideo();
    return true;
  }

  private requireSettingsActions() {
    const { runtime } = this.context;
    if (!runtime.presets || !runtime.getOriginalSettings || !runtime.applySettings) {
      throw new Error('Settings and presets are unavailable for this sketch');
    }
    return {
      presets: runtime.presets,
      baseline: runtime.getOriginalSettings(),
      apply: runtime.applySettings.bind(runtime),
    };
  }

  private async saveSettings() {
    const { settings } = this.context;
    const document = createSettingsDocument(this.state.name, settings);
    const filename = `${this.state.name}.igra.json`;
    const handle = await selectSaveDestination(filename, 'application/json', 'json');
    await saveBlob(
      new Blob([JSON.stringify(document, null, 2)], { type: 'application/json' }),
      filename,
      handle,
    );
  }

  private async loadSettings() {
    const { baseline, apply } = this.requireSettingsActions();
    const file = await selectFile('.json,application/json');
    if (!file) return;
    const text = await file.text();
    const document = parseSettingsDocument(text, this.state.name, baseline);
    const next = mergeSettings(baseline, document.settings);
    if (
      (this.context.runtime.requiresRestart?.(next) ?? true) &&
      !(await this.prepareRestart())
    )
      return;
    await apply(next);
  }

  private async importPresets() {
    const { presets } = this.requireSettingsActions();
    const file = await selectFile('.json,application/json');
    if (!file) return;
    const text = await file.text();
    const conflicts = presets.previewImport(text, 'replace');
    if (conflicts.length && !(await this.confirm('Replace all current presets with those in the file?', 'Import presets'))) return;
    presets.importDocument(text, 'replace', { overwriteConflicts: true });
  }

  private async exportPresets() {
    const { presets } = this.requireSettingsActions();
    const filename = `${this.state.name}.presets.json`;
    const handle = await selectSaveDestination(filename, 'application/json', 'json');
    await saveBlob(new Blob([presets.exportDocument()], { type: 'application/json' }), filename, handle);
  }

  private async exportRaster(type: ImageType) {
    const canvas = this.context.runtime.props.canvas;
    if (!canvas) throw new Error('Canvas is unavailable');
    const filename = `${this.state.name}.${type === 'jpeg' ? 'jpg' : type}`;
    const handle = await selectSaveDestination(
      filename,
      `image/${type}`,
      type === 'jpeg' ? 'jpg' : type,
    );
    const blob = await encodeImage(
      canvas,
      type,
      1,
      this.context.settings.background,
      () =>
        this.prompt(
          'JPEG background',
          'JPEG requires an opaque background color.',
          'Background color',
          '#ffffff',
        ),
    );
    if (blob) await saveBlob(blob, filename, handle);
  }

  private async changeHistory(direction: 'undo' | 'redo') {
    const { runtime, settings } = this.context;
    if (!runtime.history || !runtime.applySettings)
      throw new Error('Settings history is unavailable');
    if (!(await this.prepareRestart())) return;
    let result = runtime.history[direction](settings);
    if (result.status === 'conflict') {
      if (
        !(await this.confirm(
          `Some settings have changed since this action. Overwrite: ${result.conflicts.map((item) => item.path.join('.')).join(', ')}?`,
          'Settings conflict',
        ))
      )
        return;
      result = runtime.history[direction](settings, true);
    }
    if (result.status === 'applied') await runtime.applySettings(result.settings, false);
  }

  private async performAction(id: ActionId) {
    const { runtime, settings } = this.context;
    if (id.startsWith('preset:')) {
      const { presets, apply } = this.requireSettingsActions();
      const preset = presets.get(id.slice(7));
      if (!preset) throw new Error('Preset no longer exists');
      const next = mergeSettings(settings, preset);
      if (!(runtime.requiresRestart?.(next) ?? true) || (await this.prepareRestart()))
        await apply(next);
      return;
    }
    if (id.startsWith('rename-preset:') || id.startsWith('delete-preset:')) {
      const { presets } = this.requireSettingsActions();
      const rename = id.startsWith('rename-preset:');
      const name = id.slice(rename ? 'rename-preset:'.length : 'delete-preset:'.length);
      if (rename) {
        const next = await this.prompt('Rename preset', 'Enter a new name.', 'Name', name);
        if (next !== null) presets.rename(name, next.trim());
      } else if (await this.confirm(`Delete preset "${name}"?`, 'Delete preset')) {
        presets.delete(name);
      }
      return;
    }
    switch (id) {
      case 'save-settings':
        return this.saveSettings();
      case 'load-settings':
        return this.loadSettings();
      case 'import-presets':
        return this.importPresets();
      case 'export-presets':
        return this.exportPresets();
      case 'undo':
        return this.changeHistory('undo');
      case 'redo':
        return this.changeHistory('redo');
      case 'copy-settings': {
        const document = createSettingsDocument(this.state.name, settings);
        await navigator.clipboard.writeText(JSON.stringify(document.settings, null, 2));
        this.showMessage('igra-copy', 'Settings copied.', 'success');
        return;
      }
      case 'save-preset': {
        const { presets, baseline } = this.requireSettingsActions();
        const changes = settingsDifference(baseline, settings);
        if (!Object.keys(changes).length) throw new Error('There are no changes to save as a preset');
        const name = await this.prompt('Save preset', 'Enter a name for the current changes.', 'Name', '');
        if (name === null) return;
        const trimmed = name.trim();
        if (!trimmed) throw new Error('Preset name must not be empty');
        if (presets.get(trimmed)) {
          if (!(await this.confirm(`Replace preset "${trimmed}"?`, 'Replace preset'))) return;
          presets.save(trimmed, changes);
        } else presets.create(trimmed, changes);
        return;
      }
      case 'pause':
        if (!runtime.sketchManager || !settings.animate)
          throw new Error('Animation is unavailable');
        runtime.sketchManager.togglePlay();
        return;
      case 'restart':
        if (await this.prepareRestart())
          await (runtime.restartAll ? runtime.restartAll() : runtime.restart());
        return;
      case 'restore':
        if (!(await this.confirm('Restore the original settings?', 'Restore settings'))) return;
        if (await this.prepareRestart()) {
          if (!runtime.getOriginalSettings || !runtime.applySettings)
            throw new Error('Restore is unavailable');
          await runtime.applySettings(runtime.getOriginalSettings(), true, true);
        }
        return;
      case 'set-seed':
      case 'new-seed': {
        const seed =
          id === 'set-seed'
            ? await this.prompt(
                'Set seed',
                'Enter a seed for the sketch random sequence.',
                'Seed',
                String(settings.seed ?? '0'),
              )
            : String(crypto.getRandomValues(new Uint32Array(1))[0]);
        if (seed === null) return;
        if (await this.prepareRestart()) {
          if (!runtime.applySettings) throw new Error('Seed control is unavailable');
          await runtime.applySettings({ ...settings, seed });
        }
        return;
      }
      case 'image-png':
        return this.exportRaster('png');
      case 'image-jpeg':
        return this.exportRaster('jpeg');
      case 'image-webp':
        return this.exportRaster('webp');
      case 'image-svg': {
        if (settings.gl) throw new Error('SVG capture requires a 2D canvas, not WebGL');
        const captureFrame = settings.animate || !settings.svg;
        if (captureFrame ? !this.context.captureSvgFrame : !this.context.serializeSvg)
          throw new Error('SVG capture is unavailable');
        const filename = `${this.state.name}.svg`;
        const handle = await selectSaveDestination(filename, 'image/svg+xml', 'svg');
        const svg = captureFrame ? this.context.captureSvgFrame() : this.context.serializeSvg();
        await saveBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), filename, handle);
        return;
      }
      case 'record': {
        if (runtime.recording) {
          if (!runtime.stopVideo) throw new Error('Recording is unavailable');
          await runtime.stopVideo();
          return;
        }
        if (!runtime.startVideo || typeof MediaRecorder === 'undefined')
          throw new Error('Recording is unavailable');
        const supportedCodecs = {
          webm: supportedVideoCodecs('webm'),
          mp4: supportedVideoCodecs('mp4'),
        };
        const formats = videoFormats.filter((type) => supportedCodecs[type].length > 0);
        if (!formats.length) throw new Error('No supported video formats are available');
        this.videoDialog ??= createVideoExportDialog();
        const video = settings.export.video;
        const options = await this.videoDialog.request({
          defaults: {
            type: video.type ?? 'mp4',
            codec: video.codec ?? 'vp9',
            fps: video.fps ?? 0,
            audioKBitsPerSecond: video.audioKBitsPerSecond ?? 1024,
            videoMBitsPerSecond: video.videoMBitsPerSecond ?? 15,
            sampleRate: video.sampleRate ?? 48000,
            includeAudio: false,
          },
          supportedFormats: formats,
          supportedCodecs,
        });
        if (options === null) return;
        runtime.startVideo(options.type, options.includeAudio, options);
        return;
      }
      case 'settings':
      case 'resources':
      case 'plugins':
        if (!runtime.paths || !runtime.applySettings) throw new Error('Settings controls are unavailable');
        this.dialogs ??= createSketchDialogs({
          getSettings: () => this.context.settings,
          getPaths: () => new SketchPaths(globalPaths).merge(runtime.paths),
          applySettings: async (settings) => {
            if (!runtime.applySettings) throw new Error('Settings controls are unavailable');
            const before = _.cloneDeep(this.context.settings);
            if ((runtime.requiresRestart?.(settings) ?? true) && !(await this.prepareRestart()))
              throw new Error('Changes were not applied because recording is still active.');
            if (!_.isEqual(before, this.context.settings))
              throw new Error('Settings changed while preparing to apply. Review your changes and try again.');
            await runtime.applySettings(settings);
          },
        });
        this.dialogs.toggle(id);
        return;
      case 'fullscreen':
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
        return;
      case 'diagnostics':
        this.diagnosticsDialog ??= createDiagnosticsDialog({
          snapshot: this.diagnosticSnapshot,
          reset: () => this.diagnostics.resetMetrics(),
          settings: () => this.dispatch('settings'),
          notify: (message, type) => this.showMessage('igra-diagnostics-report', message, type),
        });
        this.diagnosticsDialog.toggle();
        return;
      default:
        throw new Error(`Action is unavailable: ${id}`);
    }
  }

  private cancelSequence = () => {
    this.sequence = false;
    clearTimeout(this.sequenceTimer);
  };

  private onKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    ) {
      this.cancelSequence();
      return;
    }
    const key = event.key.toLowerCase();
    if (this.sequence) {
      if (['control', 'shift', 'alt', 'meta'].includes(key)) return;
      this.cancelSequence();
      if (exportActions[key] && !event.metaKey && !event.altKey && !event.shiftKey && !event.repeat) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.dispatch(exportActions[key]);
        return;
      }
    }
    if (event.repeat) return;
    if (event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey && key === 'e') {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.sequence = true;
      this.sequenceTimer = setTimeout(() => (this.sequence = false), 3000);
    } else if (event.ctrlKey && !event.altKey && !event.metaKey) {
      const action = (event.shiftKey ? ctrlShiftActions : ctrlActions)[key];
      if (action) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.dispatch(action);
      }
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && key === ' ') {
      if (target instanceof HTMLElement && target.closest('[role="dialog"], .igra-menubar, .igra-statusbar, button, a, [role="button"], [role="slider"]')) return;
      if (!this.state.animated || !this.state.ready || this.state.busy) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.dispatch('pause');
    }
  };

  private toggleSettings() {
    const open = !this.state.settingsOpen;
    for (const pane of this.context.runtime.pane?.panes ?? []) {
      if (open) pane.hidden = false;
      pane.element.parentElement?.classList.toggle('expanded', open);
    }
    this.refresh();
  }

  private async runAction(label: string, action: () => void | Promise<void>) {
    const blocking = label !== 'diagnostics';
    if (blocking && (!this.state.ready || this.state.busy)) return;
    if (blocking) this.state.busy = true;
    try {
      await action();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      console.error(`${label} failed:`, error);
      this.showMessage(
        'igra-action-error',
        `${label} failed: ${error instanceof Error ? error.message : String(error)}`,
        'error',
      );
    } finally {
      if (blocking) this.state.busy = false;
      this.refresh();
    }
  }

  showMessage(id: string, message: string, type: MessageType) {
    if (type === 'error') this.captureError(id === 'igra-boot-error' ? 'boot' : 'action', message);
    const entry = { id, message, type };
    if (window.igraMessages) window.igraMessages.show(entry);
    else this.state.messages = [...this.state.messages.filter((item) => item.id !== id), entry];
  }

  hideMessage(id: string) {
    if (window.igraMessages) window.igraMessages.hide(id);
    else this.state.messages = this.state.messages.filter((item) => item.id !== id);
  }

  showBootError(error: unknown) {
    this.loader('hide');
    this.state.failed = true;
    this.mount();
    const detail = error instanceof Error ? error.message : String(error);
    this.showMessage(
      'igra-boot-error',
      detail
        ? `Sketch failed to start: ${detail.replace(/[.!?]+$/, '')}. See the console for details.`
        : 'Sketch failed to start. See the console for details.',
      'error',
    );
  }

  loader(action: 'hide' | 'show') {
    document.querySelectorAll<HTMLElement>('.loader').forEach((loader) => {
      loader.style.display = action === 'hide' ? 'none' : '';
    });
  }
}

if (import.meta.hot) import.meta.hot.dispose(() => activeUI?.dispose());
