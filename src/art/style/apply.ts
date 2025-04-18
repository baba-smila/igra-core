import { Style, TextStyle, StrokeStyle } from './types.js';
import { getStyleColor } from './utils.js';
import { RGBA } from '../style/color/index.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { Index } from '@igrajs/core/types/index.js';

// TODO: Add shadow support
export function applyStyle<TGroups extends string>(
  context: RenderContext,
  style: Style<TGroups>,
  index?: Index<TGroups>,
): { color: RGBA; strokeColor: RGBA } {
  const { d2 } = context;

  if (!style?.enable) {
    // clearStyle(context);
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
  const strokeColor = applyStrokeStyle(context, style.stroke, index);

  if (!strokeColor && !color) {
    // clearStyle(context);
    return;
  }

  if (color) d2.fillStyle = color.string;

  return {
    color,
    strokeColor,
  };
}

export function applyStrokeStyle<TGroups extends string>(
  context: RenderContext,
  style: StrokeStyle<TGroups>,
  index?: Index<TGroups>,
): RGBA {
  const { d2 } = context;

  if (!style?.enable) {
    // clearStroke(context);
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
    // clearStroke(context);
    return;
  }

  d2.strokeStyle = color.string;
  d2.lineWidth = style.weight;
  d2.lineCap = style.cap;

  return color;
}

export function clearStroke(context: RenderContext) {
  // context.p.clearStroke();
  context.d2.strokeStyle = context.d2.lineWidth = null;
}

export function applyTextStyle<TGroups extends string>(
  context: RenderContext,
  style: TextStyle<TGroups>,
  index?: Index<TGroups>,
): { color: RGBA; strokeColor: RGBA } {
  const { d2 } = context;

  if (!style?.enable) {
    // clearStyle(context);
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
    // clearStyle(context);
    return;
  }

  d2.font = `${style.weight} ${style.size ?? 10}px ${style.font}`;

  return applyStyle(context, style, index);
}

export function clearStyle(context: RenderContext) {
  // context.p.noFill();
  // context.p.clearStroke();
  context.d2.fillStyle =
    context.d2.strokeStyle =
    context.d2.lineWidth =
    context.d2.font =
      null;
}
