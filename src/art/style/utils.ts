import { RGBA } from '../style/color/index.js';
import { StyleBase, IndexedStyle } from './types.js';
import { defaultTrue } from '@igrajs/core/misc.js';
import { Index } from '@igrajs/core/types/index.js';

export function getStyleColor<TGroups extends string>(
  style: StyleBase,
  index?: Index<TGroups>,
  defaultToGray = false,
  applyCalculatedOpacity = true,
) {
  let color: RGBA;
  // By index
  if (index && style.colors && defaultTrue(style.indexedColor?.enable))
    color = colorByIndex(index, style) ?? RGBA.resolve(style.color);
  // From style color property
  if (!color) color = RGBA.resolve(style?.color);
  // Default to gray if wanted
  if (!color && defaultToGray) color = RGBA.resolve('gray');
  // No color - return null
  if (!color) return null;

  // Apply opacity if wanted
  if (applyCalculatedOpacity) {
    const opacity = getStyleOpacity(style, color.opacity, index);
    color.opacity = opacity;
  }

  // No opacity - return null
  if (!color.opacity) return null;

  // If we have a color with opacity, return it
  return color;
}

export function getStyleOpacity<TGroups extends string>(
  style: StyleBase,
  baseOpacity: number,
  index: Index<TGroups>,
) {
  let opacity: number;

  // Opacity group index
  if (index && style.indexedOpacity?.enable)
    opacity = opacityByIndex(style, index, style.opacity ?? baseOpacity);
  // Opacity from style opacity property
  if (typeof opacity != 'number' && typeof style.opacity == 'number')
    opacity = style.opacity;
  // Default to base opacity - style color's opacity
  if (typeof opacity != 'number') opacity = baseOpacity;

  // Opacity is null or 0 - return 0
  if (!opacity) return 0;

  return opacity;
}

export function colorByIndex(
  index: Index,
  { colors, indexedColor }: StyleBase,
): RGBA {
  indexedColor = { ...(indexedColor || {}), enable: true };
  let position = getPosition(index, indexedColor);

  return colors?.length
    ? RGBA.resolve(colors[(position + colors.length - 1) % colors.length])
    : null;
}

export function opacityByIndex(
  { indexedOpacity }: StyleBase,
  index: Index,
  max: number,
): number {
  let position = getPosition(index, indexedOpacity);
  let length = getLength(index, indexedOpacity);

  return (max / (length + 1)) * (length + 1 - (position + 1));
}

function getPosition(index: Index, indexedStyle: IndexedStyle) {
  const { group, reverse } = indexedStyle;
  const zeroBased = defaultTrue(index.zeroBased); // Zero based is default
  const length = getLength(index, indexedStyle);

  let position: number;
  if (group) position = getGroup(index, group)?.[0] ?? index.position;
  else position = index.position;

  if (reverse) position = length - position;

  return Math.max(0, zeroBased ? position : position - 1);
}

function getLength(index: Index, indexedStyle: IndexedStyle) {
  const { group } = indexedStyle;
  const zeroBased = defaultTrue(index.zeroBased); // Zero based is default

  let length: number;
  if (group) length = getGroup(index, group)?.[1] ?? index.length;
  else length = index.length;

  return zeroBased ? length : length - 1;
}

function getGroup(index: Index, group: string) {
  return index.groups?.[group] ?? Object.values(index.groups)[0];
}
