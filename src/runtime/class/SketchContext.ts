import { PluginCtors } from '@igrajs/core/internal/types/plugins/index.js';
import { SketchSettings } from '@igrajs/core/types/sketch/index.js';
import { SketchStore } from './SketchStore.js';
import { ResourceCtors } from '@igrajs/core/resources/types/index.js';
import { Sketch } from '@igrajs/core/types/index.js';
import { SketchOptions } from '@igrajs/core/runtime/types/SketchOptions.js';
import { SketchLife } from './SketchLife.js';
import { SketchRuntime } from './SketchRuntime.js';
import { UI } from '../ui/UI.js';
import { SketchLifeFunction } from '../types/SketchLifeCallbacks.js';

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

  get props() {
    return this.runtime.props;
  }

  get width() {
    return this.runtime.props.width;
  }

  get height() {
    return this.runtime.props.height;
  }
}
