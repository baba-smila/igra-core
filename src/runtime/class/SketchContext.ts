import { PluginCtors } from '@igrajs/core/internal/types/plugins/index.js';
import { SketchSettings } from '@igrajs/core/types/sketch/index.js';
import { SketchStore } from './SketchStore.js';
import { ResourceCtors } from '@igrajs/core/resources/types/index.js';
import { Sketch } from '@igrajs/core/types/index.js';
import { SketchOptions } from '@igrajs/core/runtime/types/SketchOptions.js';
import { SketchLife } from './SketchLife.js';
import { SketchRuntime } from './SketchRuntime.js';
import { UI } from '../ui/UI.js';
import { SketchArg } from '../types/SketchLifeCallbacks.js';
import { captureSvgFrame, serializeSvgContext } from '../svg/index.js';

export class SketchContext<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public settings: TSettings,
    public options: SketchOptions<TSettings, TPlugins, TResources>,
    public lifeFunc: SketchArg<TSettings, TPlugins, TResources>,
  ) {
    this.store = new SketchStore(settings);
    this.sketch = this.store.sketch;
    this.life = new SketchLife(this, lifeFunc);
    this.runtime = new SketchRuntime(this);
    this.ui = new UI(this);
    SketchContext.current = this;
  }

  public static current: SketchContext;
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

  /** Serialize the captured 2D drawing, warning about best-effort fidelity. */
  serializeSvg(): string {
    const svg = serializeSvgContext(this.runtime.renderContext?.d2);
    this.ui.showMessage(
      'igra-svg-warning',
      'Some drawing could not be exported to SVG. Check the console for details.',
      'warning',
    );
    return svg;
  }

  /** Pause playback and capture a freshly rendered frame as SVG. */
  captureSvgFrame(): string {
    const manager = this.runtime.sketchManager;
    if (!manager) throw new Error('SVG capture is unavailable before the sketch starts.');
    const svg = captureSvgFrame(this.runtime.renderContext?.d2, () => {
      manager.pause();
      manager.render();
    });
    this.ui.showMessage(
      'igra-svg-warning',
      'SVG captures one newly rendered frame; earlier drawing may be missing. Check the console for details.',
      'warning',
    );
    return svg;
  }

  /** Download the captured 2D drawing as an SVG still. */
  downloadSvg(filename = `${this.settings.name || 'sketch'}.svg`): void {
    const blob = new Blob([this.serializeSvg()], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }
}
