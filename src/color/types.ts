import { ColorNames } from './colorNames';
import { RGBA } from './RGBA';

type RGBStr = `rgb(${number}, ${number}, ${number})`;
type RGBAStr = `rgba(${number}, ${number}, ${number}, ${number})`;
type HSLStr = `hsl(${number}, ${number}, ${number})`;
type HSLAStr = `hsla(${number}, ${number}, ${number}, ${number})`;
type HEXStr = `#${string}`;

export type ColorString =
  | ColorNames
  | RGBStr
  | RGBAStr
  | HSLStr
  | HSLAStr
  | HEXStr;
export type ColorParam = ColorString | RGBA;
