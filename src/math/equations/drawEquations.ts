import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { EquationsResults, EquationString } from './types.js';
import { Color } from '@igrajs/core/art/style/color/index.js';
import { Angle } from '../class/Angle.js';

export type DrawEquations = {
  translate?: EquationString;
  offset?: EquationString;
  scale?: EquationString;
  radius?: EquationString;
  rotate?: EquationString;
  opacity?: EquationString;
  skew?: EquationString;
  start?: Omit<DrawEquations, 'start'>;
};

export const DrawEquations: DrawEquations = {
  translate: '',
  offset: '',
  scale: '',
  radius: '',
  rotate: '',
  opacity: '',
  skew: '',
};

export function drawByEquations(
  { d2 }: RenderContext,
  eq: EquationsResults<DrawEquations>,
  options?: {
    color?: Color;
    offsetAngle?: Angle;
  },
) {
  // Translation
  if (eq.translate) d2.translate(eq.translate.x, eq.translate.y);

  // Scaling
  if (eq.scale) d2.scale(eq.scale.x, eq.scale.y);

  // Skewing
  if (eq.skew) d2.transform(1, eq.skew.x, eq.skew.y, 1, 0, 0);

  // Offset
  // LOW: Solve offset angle problem
  if (eq.offset) {
    const [distance, angle] = eq.offset.array;
    if (angle) {
      const offset = Angle.fromDegrees(angle).offset2(distance);
      d2.translate(offset.x, offset.y);
    } else if (options.offsetAngle) {
      const offset = options.offsetAngle.offset2(eq.offset.single);
      d2.translate(offset.x, offset.y);
    }
    // else p.translate(eq.offset.x, eq.offset.y, eq.offset.z);
  }

  if (eq.opacity && options.color)
    d2.fillStyle = options.color.withOpacity(eq.opacity.single).string;

  // Rotation
  if (eq.rotate) d2.rotate(eq.rotate?.single * (Math.PI / 180));
}
