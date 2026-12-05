import { SketchSettings, SketchSettingsChange, Sketch } from '@igrajs/core/types/sketch/index.js';
import { Pane } from 'tweakpane';
import { autoBind } from './SketchPane.autoBind.js';
import { Disposable } from '@igrajs/core/types/index.js';
import { EventEmitter } from 'eventemitter3';
import { mergeToOrigin } from '@igrajs/core/merge.js';
import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import { PaneBindingMap } from './SketchPane.types.js';
import { defaults } from '@igrajs/core/defaults.js';
import { SketchPaneOptions, SketchPaneOptionsBase } from './SketchPane.options.js';

const EDGE_REVEAL_WIDTH = 20;

type SketchPaneEvents<TSettings extends SketchSettings> = {
  settingsChanged: (change: SketchSettingsChange<TSettings>) => void;
  sketchChanged: (sketch: Sketch<TSettings>) => void;
  restoreTriggered: () => void;
  restartTriggered: () => void;
};

// LOW: Separate Tweakpane UI logic from SketchPane logic - create abstraction
export class SketchPane<TSettings extends SketchSettings = any> implements Disposable {
  constructor(
    options?: SketchPaneOptions<TSettings>,
    public settings?: TSettings,
  ) {
    this.options = defaults(options, SketchPaneOptions) as SketchPaneOptions<TSettings>;
  }

  async dispose() {
    document.removeEventListener('pointermove', this.updateEdgeVisibility);
    document.removeEventListener('pointerleave', this.hideEdges);
    window.removeEventListener('blur', this.hideEdges);
    this.removeCurrentPane();
  }

  //#region Fields
  events = new EventEmitter<SketchPaneEvents<TSettings>>();

  // Common
  options: SketchPaneOptions<TSettings>;

  // Tweakpane
  main: Pane;
  panes: Pane[];
  bindingMap: PaneBindingMap;
  //#endregion

  //#region Actions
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
    this.hideEdges();
    this.panes.forEach((pane) => (pane.hidden = true));
  }

  init() {
    if (this.panes) return false;

    this.createMainPane();

    if (this.options.subPanes) {
      Object.entries(this.options.subPanes).forEach(([name, options], index) => {
        this.panes.push(this.createPane(options, index + 1, name)); // Main is 0
      });
    }

    document.addEventListener('pointermove', this.updateEdgeVisibility, { passive: true });
    document.addEventListener('pointerleave', this.hideEdges);
    window.addEventListener('blur', this.hideEdges);
  }

  reinit() {
    if (this.panes) {
      this.panes.forEach((pane) => pane.dispose());
      this.panes = null;
    }

    this.init();
  }

  refresh() {
    this.panes.forEach((pane) => pane.refresh());
  }

  restore() {
    this.events.emit('restoreTriggered');

    this.refresh();
  }
  //#endregion

  private removeCurrentPane() {
    this.panes?.forEach((pane) => pane.dispose());
    this.panes = null;
  }

  private updateEdgeVisibility = (event: PointerEvent) => {
    if (event.buttons) return;
    this.panes?.forEach((pane, index) => {
      if (index > 1 || pane.hidden) return;
      const container = pane.element.parentElement;
      const threshold = container.classList.contains('edge-active')
        ? container.offsetWidth
        : EDGE_REVEAL_WIDTH;
      const nearEdge =
        index === 1 ? event.clientX <= threshold : event.clientX >= window.innerWidth - threshold;
      container.classList.toggle('edge-active', nearEdge);
    });
  };

  private hideEdges = () => {
    this.panes?.forEach((pane) => pane.element.parentElement.classList.remove('edge-active'));
  };

  private applySettings(settings: TSettings) {
    mergeToOrigin(this.settings, settings);

    this.refresh();
  }

  private createMainPane() {
    this.main = new Pane();

    this.createPane();

    this.panes = [this.main];
  }

  private createPane(options?: SketchPaneOptionsBase, index: number = 0, subName?: string) {
    const isMain = index == 0;
    const pane = isMain ? this.main : new Pane();
    pane.hidden = !this._show;
    options = options || this.options;
    pane.registerPlugin(EssentialsPlugin);

    this.addPaneClasses(pane, index);
    if (options.expanded) pane.element.parentElement.classList.add('expanded');

    let exclude: string[];
    if (isMain) {
      // if (this.isRemote) this.createSelectSketchControl(this.main);

      pane.addBlade({
        view: 'separator',
      });

      exclude = this.options.subPanes
        ? (Object.values(this.options.subPanes)
            .map((p) => p.include)
            .flat() as any)
        : [];
      exclude.push(...(this.options.exclude ?? []));
    }

    this.createPaneButtons(pane, options);

    try {
      this.bindingMap = autoBind(
        pane,
        this.settings,
        this.options,
        (change) => {
          this.events.emit('settingsChanged', change);
        },
        exclude,
        subName,
      );
    } catch (e: any) {
      console.error('Auto bind failure:');
      console.error(e.stack);
      throw e;
    }

    pane.addBlade({
      view: 'separator',
    });

    if (isMain) {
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

    const flatButtons = Object.fromEntries(buttons.map((row) => Object.entries(row)).flat());

    paneButtons.on('click', (ev) => {
      const title = ev.cell.title;

      flatButtons[title]();
    });
  }

  //#endregion
}
