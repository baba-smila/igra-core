import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginOptions,
  PluginsFromCtors,
} from '@core/internal/types/plugins/index.js';
import {
  CanvasSketchProps,
  SketchProps,
} from '@core/runtime/types/SketchProps.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/SketchSettings.js';
import { SketchStore } from './SketchStore.js';
import {
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourceOptions,
  ResourcesFromCtors,
} from '@core/resources/types/index.js';
import {
  Ctor,
  Disposable,
  DrawingContext,
  Sketch,
  SketchPaneBindings,
  SketchPaneOptions,
} from '@core/types/index.js';
import { SketchOptions } from '@core/runtime/types/SketchOptions.js';
import { defaults } from '@core/defaults.js';
import { mapObject } from '@core/object.js';
import { tryThenOnBodyClick } from '@core/dom.js';
import { arrayOrObject, defaultTrue } from '@core/misc.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import p5 from 'p5';
import { mergeToOrigin } from '@core/merge.js';
import { IgraDefaults } from '../defaults.js';
import _ from 'lodash';
import {
  ExtensionFactory,
  ExtensionInstance,
  ExtensionFactoryOptions,
  ExtensionSet,
} from '@core/internal/types/extensions/index.js';
import { SketchLife } from './SketchLife.js';
import { SketchRuntime } from './SketchRuntime.js';
import { UI } from './UI.js';
import { SketchLifeFunction } from '../types/SketchLife.js';

export class SketchContext<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public settings: TSettings,
    public options: SketchOptions<TSettings, TPlugins, TResources>,
    public lifeFunc: SketchLifeFunction<TSettings, TPlugins, TResources>,
  ) {
    this.store = new SketchStore(settings);
    this.sketch = this.store.sketch;
    this.life = new SketchLife(this, lifeFunc);
    this.runtime = new SketchRuntime(this);
    this.ui = new UI(this);
  }

  public sketch: Sketch<TSettings>;
  public store: SketchStore<TSettings>;
  public life: SketchLife<TSettings, TPlugins, TResources>;
  public runtime: SketchRuntime<TSettings, TPlugins, TResources>;
  public ui: UI;
}
