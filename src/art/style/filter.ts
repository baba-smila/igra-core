import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

export type Filter = {
  grayscale?: number;
  blur?: number;
  brightness?: number;
  contrast?: number;
  invert?: number;
  opacity?: number;
  saturate?: number;
  sepia?: number;
  hue?: number;
};

export const Filter: Filter = {
  grayscale: 0,
  blur: 0,
  brightness: 0,
  contrast: 0,
  invert: 0,
  opacity: 0,
  saturate: 0,
  sepia: 0,
  hue: 0,
};

export function clearFilter(context: RenderContext) {
  context.d2.filter = 'none';
  context.d2.globalAlpha = 1;
}

export function applyFilter(
  context: RenderContext,
  options: Filter,
  render?: () => void,
) {
  if (!options) return;
  let filter = '';
  const {
    grayscale,
    blur,
    brightness,
    contrast,
    invert,
    opacity,
    saturate,
    sepia,
    hue,
  } = options;

  if (blur) filter += `blur(${blur}px) `;
  if (brightness) filter += `brightness(${brightness}%) `;
  if (contrast) filter += `contrast(${contrast}%) `;
  if (grayscale) filter += `grayscale(${grayscale}%) `;
  if (invert) filter += `invert(${invert}%) `;
  if (saturate) filter += `saturate(${saturate}%) `;
  if (sepia) filter += `sepia(${sepia}%) `;
  if (hue) filter += `hue-rotate(${hue}deg) `;

  if (opacity) context.d2.globalAlpha = opacity / 100;

  context.d2.filter = filter;

  if (render) {
    render();
    clearFilter(context);
  }
}
