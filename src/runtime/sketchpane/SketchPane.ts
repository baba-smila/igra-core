import { SocketClientBase } from '@core/internal/socket/index.js';
import {
  SketchSettings,
  SketchSettingsChange,
  Sketch,
  Sketches,
  SketchSettingsUpdate,
  SketchPreset,
  SketchPresets,
  SketchPaneOptionsBase,
  SketchPaneButtons,
  SketchPaneOptions,
} from '@core/types/sketch/index.js';
import { Pane } from 'tweakpane';
import { autoBind } from './autoBind.js';
import { Disposable } from '@core/types/index.js';
import { Subject } from 'rxjs';
import { mergeToOrigin } from '@core/merge.js';
import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import { FpsGraphBladeApi } from '@tweakpane/plugin-essentials';
import { InputBindingApi, ListInputBindingApi } from '@tweakpane/core';
import _ from 'lodash';
import { emptyListState } from './const.js';
import { PaneBindingMap, PaneList, PaneActions } from './types.js';
import { SketchGatewayEvents } from '@core/internal/socket/contracts/Sketch.contract.js';
import { defaults } from '@core/defaults.js';
import { debounce } from 'ts-debounce';

// TODO: Separate Tweakpane UI logic from SketchPane logic - create abstraction
// PROJECT: SketchPane and UI with react
export class SketchPane<TSettings extends SketchSettings = any>
  extends SocketClientBase<SketchGatewayEvents<TSettings>>
  implements Disposable
{
  constructor(
    options?: SketchPaneOptions<TSettings>,
    sketch?: Partial<Sketch<TSettings>>,
    public settings?: TSettings,
  ) {
    super('sketch');

    this.options = defaults(
      options,
      SketchPaneOptions,
    ) as SketchPaneOptions<TSettings>;

    this.sketch.current = sketch as any;

    this.isRemote = !sketch;
    this.isSketch = !!sketch;
  }

  async dispose() {
    super.dispose();
    this.removeCurrentPane();
  }

  //#region Fields
  // Flags
  isRemote: boolean;
  isSketch: boolean;

  // Events
  private onSettingsChangedDebounced = debounce(
    (change: SketchSettingsChange<TSettings>) =>
      this.onSettingsChanged.next(change),
    50,
    {
      maxWait: 150,
    },
  );
  onSettingsChanged: Subject<SketchSettingsChange<TSettings>> = new Subject();
  onSketchChanged: Subject<Sketch<TSettings>> = new Subject();
  onResetClicked: Subject<void> = new Subject();

  // Common
  id: number;
  options: SketchPaneOptions<TSettings>;
  connected: boolean = false;
  sketch: PaneList<Sketch<TSettings>> = {
    all: {},
    state: emptyListState,
    emptyLabel: 'no sketches running',
    selectLabel: 'select a sketch',
    itemLabel: (item) =>
      `${item.nickname} (${item.settings.name})` ||
      `${item.settings.name} (${item.id})`,
  };
  preset: PaneList<SketchPreset<TSettings>> = {
    all: {},
    state: emptyListState,
    emptyLabel: 'no existing presets',
    selectLabel: 'select a preset',
    itemLabel: (item) => item.name,
  };
  presetBindings: {
    list?: ListInputBindingApi<string>;
    title?: InputBindingApi;
  } = {};
  sketchBindings: {
    list?: ListInputBindingApi<string>;
  } = {};

  // ui
  main: Pane;
  panes: Pane[];
  bindingMap: PaneBindingMap;
  selectSketchPane: Pane;
  fpsGraph: FpsGraphBladeApi;
  //#endregion

  //#region Initialization
  async connect() {
    if (this.connected) return;

    this.id = _.random(10000000, 99999999);

    await super.connect();

    if (this.isSketch) await this.connectSketch();
    if (this.isRemote) await this.connectRemote();

    // Common
    await this.initPresets();

    this.connected = true;

    this.reinit();

    return true;
  }

  //#endregion

  //#region Sketch
  async connectSketch() {
    const options = _.cloneDeep(this.options);

    this.on('execute', (action: string) => this.executeAction(action));

    this.on('update', (update: SketchSettingsUpdate<TSettings>) =>
      this.applySettingsUpdate(update),
    );

    try {
      this.sketch.current = await this.emit('sketch', {
        ...this.sketch.current,
        name: this.settings.name,
        settings: this.settings,
        options: {
          ...options,
          buttons: this.emptyButtonCallbacks(options.buttons),
        },
      } as Sketch<TSettings>);

      // mergeToOrigin(this.settings, this.sketch.current.settings);
    } catch (e) {
      console.error(e);
    }
  }

  private emptyButtonCallbacks(buttons: SketchPaneButtons): SketchPaneButtons {
    if (!buttons) return;

    buttons = _.cloneDeep(buttons);

    buttons.forEach((row) => {
      for (let title in row) {
        row[title] = null;
      }
    });

    return buttons;
  }

  refresh() {
    this.panes.forEach((pane) => pane.refresh());
  }

  reset() {
    this.preset.state.inputValue = '';
    this.preset.state.currentValue = null;

    this.onResetClicked.next();

    this.refresh();
  }

  private applySettings(settings: TSettings) {
    this.suspendChanges();

    mergeToOrigin(this.settings, settings);

    this.refresh();

    this.sendUpdate();
  }
  //#endregion

  //#region Remote
  private async connectRemote() {
    await this.emit('remote'); // Subscribe as a remote (general)

    this.on('fps', (time) => {
      this.fpsGraph?.begin();
      setTimeout(() => this.fpsGraph?.end(), time);
    });

    this.on('update', (update) => this.applySettingsUpdate(update));

    await this.loadSketches();

    this.createSelectSketchPane(!!this.sketch.state.one);

    if (this.sketch.state.one) this.loadSketch(this.sketch.state.one);
  }

  private async loadSketches() {
    this.on('sketches', (sketches) => {
      this.setSketches(sketches);

      if (this.sketch.state.empty) {
        this.removeCurrentPane();
        this.selectSketchPane.hidden = false;
      }

      if (this.sketch.state.one) this.loadSketch(this.sketch.state.one);
    });

    this.setSketches(await this.emit('sketches'));
  }

  private setSketches(sketches: Sketches<TSettings>) {
    this.setList(this.sketch, sketches, this.sketchBindings.list);
  }

  private createSelectSketchPane(hidden: boolean) {
    if (this.selectSketchPane) return;

    this.selectSketchPane = new Pane();
    this.selectSketchPane.hidden = hidden;
    this.addPaneClasses(this.selectSketchPane, 'select');

    this.createSelectSketchControl(this.selectSketchPane);
  }

  // TODO: Finish up sketch selection
  private createSelectSketchControl(pane: Pane) {
    this.sketchBindings.list = pane
      .addBinding(this.sketch.state, 'currentValue', {
        label: 'sketch',
        options: this.sketch.state.options,
        disabled: this.sketch.state.empty,
      })
      .on('change', (ev) => {
        if (this._changesSuspended) return;

        if (ev.value) this.loadSketch(this.sketch.all[ev.value]);
      }) as ListInputBindingApi<string>;
  }

  private removeCurrentPane() {
    this.panes?.forEach((pane) => pane.dispose());
    this.panes = null;
    this.presetBindings = {};
  }

  private async loadSketch(sketch: Sketch<TSettings>) {
    this.selectSketchPane.hidden = true;

    await this.emit('remote', sketch.id); // Subscribe as a remote (specific)

    this.sketch.current = sketch;
    this.settings = sketch.settings;
    this.options = sketch.options;
    this.options.buttons = this.buttonsEmitExecute(this.options.buttons);

    await this.show();
  }

  private buttonsEmitExecute(buttons: SketchPaneButtons) {
    buttons?.forEach((row) => {
      for (let title in row) {
        row[title] = () => this.emit('execute', title);
      }
    });

    return buttons;
  }
  //#endregion

  //#region Common
  applySettingsUpdate(update: SketchSettingsUpdate<TSettings>) {
    if (update.paneId == this.id) return;

    this.suspendChanges();

    mergeToOrigin(this.settings, update.settings);

    if (update.change) this.bindingMap[update.change.path].refresh();
    else this.refresh();
  }

  private sendUpdateDebounced = debounce(
    (change) => this.sendUpdate(change),
    50,
    {
      maxWait: 150,
    },
  );

  async sendUpdate(change?: SketchSettingsChange<TSettings>) {
    const update: SketchSettingsUpdate<TSettings> = {
      id: this.sketch.current.id,
      settings: this.settings,
      isSketch: this.isSketch,
      paneId: this.id,
      change,
    };

    await this.emit('update', update);
  }

  private _beginFpsTime: number;
  async fpsBegin() {
    if (this.isSketch) this.fpsGraph?.begin();

    this._beginFpsTime = performance.now();
  }

  async fpsEnd() {
    if (this.isSketch) this.fpsGraph?.end();

    await this.emit('fps', performance.now() - this._beginFpsTime);
  }

  async deletePreset() {
    if (this.preset.current)
      await this.emit('deletePreset', this.preset.current.name);
  }

  async savePreset(name: string) {
    await this.emit('savePreset', {
      name,
      sketch: this.sketch.current.settings.name,
      settings: this.settings,
    } as SketchPreset<TSettings>);
  }

  private _changesSuspended = false;
  private _resumeChanges = _.debounce(
    () => (this._changesSuspended = false),
    1000,
  );
  private suspendChanges() {
    this._changesSuspended = true;
    this._resumeChanges();
  }

  private triggerChange(change: SketchSettingsChange<TSettings>) {
    if (this.isSketch) this.onSettingsChangedDebounced(change);

    if (!this._changesSuspended) this.sendUpdateDebounced(change);
  }

  private _show = false;
  async show() {
    this._show = true;
    if (this.panes) {
      this.panes.forEach((pane) => (pane.hidden = false));
      return;
    }
  }

  hide() {
    this._show = false;
    this.panes.forEach((pane) => (pane.hidden = true));
  }

  init() {
    if (this.panes) return false;

    this.createMainPane();

    this.options.subPanes &&
      Object.entries(this.options.subPanes).forEach(
        ([name, options], index) => {
          this.panes.push(this.createPane(options, index + 1, name)); // Main is 0
        },
      );
  }

  reinit() {
    if (this.panes) {
      this.panes.forEach((pane) => pane.dispose());
      this.panes = null;
    }

    this.init();
  }

  private createMainPane() {
    this.main = new Pane();

    this.createPane();
    this.creatFpsGraph();

    this.panes = [this.main];
  }

  private createPane(
    options?: SketchPaneOptionsBase,
    index: number = 0,
    subName?: string,
  ) {
    const isMain = index == 0;
    const pane = isMain ? this.main : new Pane();
    pane.hidden = !this._show;
    options = options || this.options;
    pane.registerPlugin(EssentialsPlugin);

    this.addPaneClasses(pane, index);
    if (options.expanded) pane.element.parentElement.classList.add('expanded');

    let exclude: string[];
    if (isMain) {
      this.createMainPaneButtons();

      if (this.isRemote) this.createSelectSketchControl(this.main);

      pane.addBlade({
        view: 'separator',
      });

      exclude = this.options.subPanes
        ? (Object.values(this.options.subPanes)
            .map((p) => p.include)
            .flat() as any)
        : [];
    }

    this.createPaneButtons(pane, options);

    try {
      this.bindingMap = autoBind(
        pane,
        this.settings,
        this.options,
        (change) => {
          this.triggerChange(change);
        },
        exclude,
        subName,
      );
    } catch (e) {
      console.error('Auto bind failure:');
      console.error(e.stack);
      throw e;
    }

    pane.addBlade({
      view: 'separator',
    });

    if (isMain) {
      this.createSketchControls();
      pane.addBlade({
        view: 'separator',
      });
    }

    return pane;
  }

  private addPaneClasses(pane: Pane, id: string | number) {
    pane.element.parentElement.classList.add(`sketchpane`);
    pane.element.parentElement.classList.add(`pane-${id.toString()}`);
  }

  private createPaneButtons(pane: Pane, options: SketchPaneOptionsBase) {
    const { buttons } = options;

    if (!buttons?.length) return;

    const paneButtons = pane.addBlade({
      view: 'buttongrid',
      size: [buttons.length, buttons[0].length],
      cells: (x, y) => ({
        title: buttons.map((row) => Object.keys(row))[y][x],
      }),
    }) as EssentialsPlugin.ButtonGridApi;

    const flatButtons = Object.fromEntries(
      buttons.map((row) => Object.entries(row)).flat(),
    );

    paneButtons.on('click', (ev) => {
      const title = ev.cell.title;

      if (this.isSketch) flatButtons[title]();
      else this.emit('execute', title);
    });
  }

  private createMainPaneButtons() {
    const buttons = this.main.addBlade({
      view: 'buttongrid',
      size: [3, 1],
      cells: (x, y) => ({
        title: [
          [
            PaneActions.restart,
            PaneActions.reset,
            this.isSketch ? PaneActions.close : PaneActions.refresh,
          ],
        ][y][x],
      }),
    }) as EssentialsPlugin.ButtonGridApi;

    buttons.on('click', (ev) => {
      this.executeAction(ev.cell.title);
    });
  }

  private executeAction(action: string) {
    switch (action) {
      case PaneActions.restart:
        if (this.isSketch) this.onSettingsChanged.next(null);
        else this.emit('execute', PaneActions.restart);
        break;
      case PaneActions.reset:
        if (this.isSketch) this.reset();
        else this.emit('execute', PaneActions.reset);
        break;
      case PaneActions.refresh:
        if (this.isSketch) location.reload();
        else this.emit('execute', PaneActions.refresh);
        break;
      case PaneActions.close:
        if (this.panes) this.hide();
        break;
    }
  }

  private creatFpsGraph() {
    this.fpsGraph = this.main.addBlade({
      view: 'fpsgraph',
      rows: 3,
    }) as any;
  }

  private createSketchControls() {
    if (this.isSketch) {
      this.main.addBinding(this.sketch.current, 'nickname').on('change', () => {
        this.emit('updateSketch', this.sketch.current);
        this.onSketchChanged.next(this.sketch.current);
      });
    }

    if (this._presetsInitialized) this.createPresetControls();
  }

  private createPresetControls() {
    this.presetBindings.title = this.main.addBinding(
      this.preset.state,
      'inputValue',
      {
        label: 'preset name',
      },
    ) as InputBindingApi;

    this.presetBindings.list = this.main
      .addBinding(this.preset.state, 'currentValue', {
        label: 'load preset',
        options: this.preset.state.options,
        disabled: this.preset.state.empty,
      })
      .on('change', (ev) => {
        if (this._changesSuspended) return;

        this.preset.state.inputValue = ev.value;
        this.preset.state.currentValue = null;

        this.preset.current = this.preset.all[ev.value];
        this.applyPreset(this.preset.current);
      }) as ListInputBindingApi<string>;

    const buttons = this.main.addBlade({
      view: 'buttongrid',
      size: [2, 1],
      cells: (x, y) => ({
        title: [['add', 'remove']][y][x],
      }),
      label: ' ',
    }) as EssentialsPlugin.ButtonGridApi;

    buttons.on('click', (ev) => {
      if (ev.cell.title == 'add') this.savePreset(this.preset.state.inputValue);
      else this.deletePreset();
    });
  }

  private _presetsInitialized = false;
  private async initPresets() {
    this.on('presets', (presets) => {
      this.setPresets(presets);
    });

    this.setPresets(
      await this.emit('presets', this.sketch.current.settings.name),
    );

    this._presetsInitialized = true;
  }

  private setPresets(presets: SketchPresets<TSettings>) {
    this.setList(this.preset, presets, this.presetBindings.list);
  }

  private applyPreset(preset: SketchPreset<TSettings>) {
    this.applySettings(preset.settings);
  }

  private setList<T extends object>(
    list: PaneList<T>,
    loaded: { [key: string]: T },
    listBinding?: ListInputBindingApi<string>,
  ) {
    list.all = loaded;

    const entries = Object.entries(loaded);

    const state = Object.assign(list.state, {
      one: entries.length == 1 ? entries[0][1] : null,
      empty: !entries.length,
      length: entries.length,
      value: !entries.length ? '' : list.state.currentValue,
      options: !entries.length
        ? [{ text: list.emptyLabel, value: '' }]
        : [
            { text: list.selectLabel, value: '' },
            ...entries.map(([key, entry]) => ({
              text: list.itemLabel(entry),
              value: key,
            })),
          ],
    });

    if (listBinding) {
      listBinding.disabled = state.empty;
      listBinding.options = state.options;
      listBinding.refresh();
    }

    Object.assign(list.state, state);
  }
  //#endregion
}
