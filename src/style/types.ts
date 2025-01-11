import { d } from '@igrajs/common/defaults';
import { ColorParam } from '@igrajs/core/color';
import { THE_STYLE, HORIZ_ALIGN, VERT_ALIGN } from 'p5';

export type IndexedStyle<TGroups extends string = any> = {
  enable: boolean;
  reverse?: boolean;
  group?: TGroups;
};

export const IndexedStyle: IndexedStyle = {
  enable: false,
  reverse: false,
  group: '',
};

export type StyleBase<TGroups extends string = any> = {
  enable?: boolean; // Default: false
  color?: ColorParam;
  colors?: ColorParam[];
  indexedColor?: IndexedStyle<TGroups>;
  opacity?: number;
  indexedOpacity?: IndexedStyle<TGroups>;
};

export const StyleBase: StyleBase = {
  enable: false,
  color: 'White',
  opacity: 1,
  colors: [],
  indexedColor: IndexedStyle,
  indexedOpacity: IndexedStyle,
};

export type Style<TGroups extends string = any> = StyleBase<TGroups> & {
  stroke?: StrokeStyle<TGroups>;
  text?: TextStyle<TGroups>;
};

export type StrokeStyle<TGroups extends string = any> = StyleBase<TGroups> & {
  weight?: number;
  cap?: 'butt' | 'round' | 'square';
};

export const StrokeStyle: StrokeStyle = {
  ...d(StyleBase),
  weight: 1,
  cap: 'square',
};

export type TextStyle<TGroups extends string = any> = StyleBase<TGroups> & {
  font?: string;
  size?: number;
  weight?: 'bold' | 'normal' | 'italic' | 'bolditalic';
  halign?: 'left' | 'center' | 'right' | 'start' | 'end';
  valign?:
    | 'top'
    | 'hanging'
    | 'bottom'
    | 'middle'
    | 'alphabetic'
    | 'ideographic';
  stroke?: StrokeStyle<TGroups>;
};

export const TextStyle: TextStyle = {
  ...d(StyleBase),
  font: 'Arial',
  size: 12,
  weight: 'normal',
  halign: 'left',
  valign: 'top',
  stroke: d(StrokeStyle),
};

export const Style: Style = {
  ...StyleBase,
  enable: true,
  stroke: d(StrokeStyle),
  text: d(TextStyle),
};
