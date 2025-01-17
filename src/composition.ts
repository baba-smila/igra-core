import { DrawingContext } from '@igrajs/core/types/DrawingContext.js';

export type Composition = {
  timing: 'before' | 'after';
  operation?: GlobalCompositeOperation;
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
  dContext: DrawingContext,
  composition: Composition,
  drawMask: () => void,
  draw: () => void,
) {
  const { d2 } = dContext;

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
