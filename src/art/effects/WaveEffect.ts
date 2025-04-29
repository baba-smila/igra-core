import { SketchPaneBindings } from '@igrajs/core/sketchpane/SketchPane.options.js';
import { Effect } from './types/Effect.js';
import { EffectInstance } from './types/EffectInstance.js';
import { EffectOptions } from './types/EffectOptions.js';
import { SketchContext } from '@igrajs/core/runtime/index.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';
import { toObject } from '@igrajs/core/array.js';

export type WaveEffectOptions = EffectOptions & {
  amplitude: number;
  frequency: number;
  ampIncrease?: number;
  freqIncrease?: number;
  direction?: 'horizontal' | 'vertical' | 'both';
  animate?: boolean;
  renderBG?: boolean;
};

export class WaveEffect implements Effect<WaveEffectOptions> {
  name = 'wave';
  options: WaveEffectOptions;
  defaults: WaveEffectOptions = {
    enable: true,
    amplitude: 10,
    frequency: 2,
    direction: 'horizontal',
    animate: true,
    freqIncrease: 0,
    ampIncrease: 0,
    renderBG: false,
  };

  paths: SketchPaths<WaveEffectOptions> = {
    bindings: {
      direction: {
        options: toObject(['horizontal', 'vertical', 'both']),
      },
      amplitude: {
        step: 0.1,
        min: 0,
        max: 100,
      },
      frequency: {
        step: 0.1,
        min: 0,
        max: 100,
      },
      ampIncrease: {
        step: 0.01,
        min: 0,
        max: 10,
      },
      freqIncrease: {
        step: 0.01,
        min: 0,
        max: 10,
      },
    },
  };

  async createInstance({ width, height, props }: SketchContext) {
    return {
      apply: (source: RenderContext, target: RenderContext) => {
        const {
          amplitude,
          frequency,
          direction,
          animate,
          ampIncrease,
          freqIncrease,
          renderBG,
        } = this.options;
        let offscreen = RenderContext.createOffscreen(width, height, {
          willReadFrequently: true,
        });
        const time = animate ? props.time || 1 : 1;

        if (renderBG) offscreen.d2.drawImage(source.canvas, 0, 0);

        if (direction == 'horizontal' || direction == 'both') {
          let amp = amplitude;
          let freq = frequency;
          // Apply the wave effect by shifting pixels horizontally
          for (let y = 0; y < height; y++) {
            amp += ampIncrease || 0;
            freq += freqIncrease || 0;
            const offset = Math.floor(amp * Math.sin(freq * y * 0.01));
            offscreen.d2.drawImage(
              source.canvas,
              0,
              y,
              width,
              1,
              offset,
              y,
              width,
              1,
            );
          }
        }

        if (direction == 'both') {
          source = offscreen;
          offscreen = RenderContext.createOffscreen(width, height, {
            willReadFrequently: true,
          });
        }

        if (direction == 'vertical' || direction == 'both') {
          let amp = amplitude;
          let freq = frequency;
          // Apply the wave effect by shifting pixels vertically
          for (let x = 0; x < width; x++) {
            amp += ampIncrease || 0;
            freq += freqIncrease || 0;
            const offset = Math.floor(amp * Math.sin(freq * x * 0.01));
            offscreen.d2.drawImage(
              source.canvas,
              x,
              0,
              1,
              height,
              x,
              offset,
              1,
              height,
            );
          }
        }

        // Scale to compensate for the amplitude - from the center
        // target.d2.translate(width / 2, height / 2);
        // target.d2.scale(1 + amplitude / 100, 1 + amplitude / 100);
        // target.d2.translate(-width / 2, -height / 2);
        target.d2.drawImage(offscreen.canvas, 0, 0);
      },
      dispose: () => {},
    } as EffectInstance;
  }
}
