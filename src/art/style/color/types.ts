import { ColorNames } from './colorNames.js';
import { Color } from './class/Color.js';

type RGBStr = `rgb(${number}, ${number}, ${number})`;
type RGBAStr = `rgba(${number}, ${number}, ${number}, ${number})`;
type HSLStr = `hsl(${number}, ${number}, ${number})`;
type HSLAStr = `hsla(${number}, ${number}, ${number}, ${number})`;
type HEXStr = `#${string}`;

export type ColorString =
  | ColorNames
  | Lowercase<ColorNames>
  | RGBStr
  | RGBAStr
  | HSLStr
  | HSLAStr
  | HEXStr
  | string;
export type ColorParam = string | ColorString | Color;
