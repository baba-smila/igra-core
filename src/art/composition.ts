import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { defaults } from 'lodash';
import { merge } from '../merge.js';

export type Composition = {
  timing: 'before' | 'after';
  operation?: GlobalCompositeOperation;
};

// Defaults
export const Composition: Composition = {
  timing: 'before',
  operation: 'source-over',
};

export type CompositeOperation =
  | 'color'
  | 'color-burn'
  | 'color-dodge'
  | 'copy'
  | 'darken'
  | 'destination-atop'
  | 'destination-in'
  | 'destination-out'
  | 'destination-over'
  | 'difference'
  | 'exclusion'
  | 'hard-light'
  | 'hue'
  | 'lighten'
  | 'lighter'
  | 'luminosity'
  | 'multiply'
  | 'overlay'
  | 'saturation'
  | 'screen'
  | 'soft-light'
  | 'source-atop'
  | 'source-in'
  | 'source-out'
  | 'source-over'
  | 'xor';

export const CompositeOperation: CompositeOperation[] = [
  'color',
  'color-burn',
  'color-dodge',
  'copy',
  'darken',
  'destination-atop',
  'destination-in',
  'destination-out',
  'destination-over',
  'difference',
  'exclusion',
  'hard-light',
  'hue',
  'lighten',
  'lighter',
  'luminosity',
  'multiply',
  'overlay',
  'saturation',
  'screen',
  'soft-light',
  'source-atop',
  'source-in',
  'source-out',
  'source-over',
  'xor',
];

export function compose(
  context: RenderContext,
  composition: Composition,
  drawMask: () => void,
  draw: () => void,
) {
  composition = merge(Composition, composition);

  const { d2 } = context;

  if (composition.timing == 'before') {
    drawMask();
    if (composition.operation)
      d2.globalCompositeOperation = composition.operation;
  }

  draw();

  if (composition.timing == 'after') {
    if (composition.operation)
      d2.globalCompositeOperation = composition.operation;
    drawMask();
  }
}
