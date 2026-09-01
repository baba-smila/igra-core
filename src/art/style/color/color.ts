import uniqolor from 'uniqolor';
import { Color } from './class/Color.js';
import { ColorParam, ColorString } from './types.js';

export * from './class/Color.js';

const defaultOpacity = 0.2;

export const transparent = new Color(0, 0, 0, 0);

export function transparentWhite(opacity = defaultOpacity) {
  return new Color(255, 255, 255, opacity);
}

export type PaletteHarmony = 'complement' | 'split' | 'triad' | 'tetrad' | 'analogous';

export function palette(base: Color, size: number = null, harmony: PaletteHarmony = 'tetrad') {
  let palette: Color[];

  switch (harmony) {
    case 'complement':
      palette = harmonize(base, 180, 180, 1);
      break;
    case 'split':
      palette = harmonize(base, 150, 210, 60);
      break;
    case 'triad':
      palette = harmonize(base, 120, 240, 120);
      break;
    case 'tetrad':
      palette = harmonize(base, 90, 270, 90);
      break;
    case 'analogous':
      palette = harmonize(base, 30, 90, 30);
      break;
  }

  if (!size) return palette;

  while (palette.length < size) palette = palette.concat(palette);

  return palette.slice(0, size);
}

export function beautifulRandomPalette(amount = 5, opacity = defaultOpacity) {
  return palette(Color.resolve(beatifulRandomColor()).withOpacity(opacity), amount);
}

export function randomPalette(amount = 5, opacity = defaultOpacity) {
  return palette(randomColor(opacity), amount);
}

export function harmonize(color: ColorParam, start: number, end: number, interval: number) {
  const firstColor = Color.resolve(color);
  const colors: Color[] = [firstColor];
  const [h, s, l, a] = firstColor.hsla;

  for (let i = start; i <= end; i += interval) {
    const newH = (h + i) % 360;

    colors.push(Color.fromHSLA(newH, s, l, a));
  }

  return colors;
}

export function colorMapRange(
  value: number,
  start: number,
  end: number,
  startColor: ColorParam,
  endColor: ColorParam,
) {
  const startColorRGBA = Color.resolve(startColor);
  const endColorRGBA = Color.resolve(endColor);

  return new Color(
    value.map(start, end, startColorRGBA.r, endColorRGBA.r),
    value.map(start, end, startColorRGBA.g, endColorRGBA.g),
    value.map(start, end, startColorRGBA.b, endColorRGBA.b),
    value.map(start, end, startColorRGBA.a, endColorRGBA.a),
  );
}

export function randomColor(opacity = defaultOpacity) {
  const random = uniqolor.random();

  return Color.resolve(random.color as any).withOpacity(opacity);
}

export function randomColors(amount: number, opacity = defaultOpacity) {
  return new Array(amount).fill(0).map(() => randomColor(opacity));
}

export const beatifulRandomColor = () =>
  beautifulColors[Math.floor(Math.random() * beautifulColors.length)];

const beautifulColors: ColorString[] = [
  '#c8ccbf',
  '#9eacb1',
  '#6b3fa0',
  '#65000b',
  '#de2b51',
  '#009874',
  '#854442',
  '#ff7373',
  '#505656',
  '#f5b932',
  '#267de3',
  '#9a051f',
  '#a05670',
  '#7758b3',
  '#000f89',
  '#f65058',
  '#6b6b2d',
  '#f48177',
  '#c58d82',
  '#c8a19d',
  '#f798a4',
  '#e63e63',
  '#f05360',
  '#a26128',
  '#bd946b',
  '#b77b82',
  '#ec4d1c',
];
