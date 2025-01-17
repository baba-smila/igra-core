import { Style, TextStyle, StrokeStyle } from './types.js';
import { getStyleColor } from './utils.js';
import { RGBA } from '../color/index.js';
import { DrawingContext } from '../types/DrawingContext.js';
import { Index } from '@igrajs/base/types/index.js';

export function applyStyle<TGroups extends string>(
  dContext: DrawingContext,
  style: Style<TGroups>,
  index?: Index<TGroups>,
): { color: RGBA; strokeColor: RGBA } {
  const { d2 } = dContext;

  if (!style?.enable) {
    // clearStyle(dContext);
    return;
  }

  // Color string as style - deprecated
  // if (typeof style === 'string') {
  //   const resolve = RGBA.resolve(style);

  //   d2.fillStyle = resolve.string;

  //   return {
  //     color: resolve,
  //     strokeColor: null,
  //   };
  // }

  const color = getStyleColor(style, index);
  const strokeColor = applyStrokeStyle(dContext, style.stroke, index);

  if (!strokeColor && !color) {
    // clearStyle(dContext);
    return;
  }

  if (color) d2.fillStyle = color.string;

  return {
    color,
    strokeColor,
  };
}

export function applyStrokeStyle<TGroups extends string>(
  dContext: DrawingContext,
  style: StrokeStyle<TGroups>,
  index?: Index<TGroups>,
): RGBA {
  const { d2 } = dContext;

  if (!style?.enable) {
    // clearStroke(dContext);
    return;
  }

  // Color string as style - deprecated
  // const strokeStyle: StrokeStyle =
  //   typeof style === 'string'
  //     ? {
  //         ...d(StrokeStyle),
  //         enable: true,
  //         color: style,
  //       }
  //     : style;

  const color = getStyleColor(style, index);

  if (!color || !style.weight) {
    // clearStroke(dContext);
    return;
  }

  d2.strokeStyle = color.string;
  d2.lineWidth = style.weight;
  d2.lineCap = style.cap;

  return color;
}

export function clearStroke(dContext: DrawingContext) {
  // dContext.p.clearStroke();
  dContext.d2.strokeStyle = dContext.d2.lineWidth = null;
}

export function applyTextStyle<TGroups extends string>(
  dContext: DrawingContext,
  style: TextStyle<TGroups>,
  index?: Index<TGroups>,
): { color: RGBA; strokeColor: RGBA } {
  const { d2 } = dContext;

  if (!style?.enable) {
    // clearStyle(dContext);
    return;
  }

  // Color string as style - deprecated - too heavy
  // const textStyle: TextStyle =
  //   typeof style === 'string'
  //     ? {
  //         ...d(TextStyle),
  //         enable: true,
  //         color: style,
  //       }
  //     : style;

  if (!style.enable || !style.weight) {
    // clearStyle(dContext);
    return;
  }

  d2.font = `${style.weight} ${style.size ?? 10}px ${style.font}`;

  return applyStyle(dContext, style, index);
}

export function clearStyle(dContext: DrawingContext) {
  // dContext.p.noFill();
  // dContext.p.clearStroke();
  dContext.d2.fillStyle =
    dContext.d2.strokeStyle =
    dContext.d2.lineWidth =
    dContext.d2.font =
      null;
}
