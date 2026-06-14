import p5 from 'p5';
import { ColorNames } from './colorNames.js';
import { ColorParam } from './types.js';
import { hexToRgba, hslaToRgba, rgbaToHex, rgbaToHsla } from './utils.js';
import '@igrajs/core/extensions/index.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';

export type Color = ColorNames | Lowercase<ColorNames> | `#${string}` | string;

export class RGBA /*extends Primitive*/ {
  // constructor(props: Partial<RGBA>);
  // constructor(r: number, g: number, b: number, a?: number);Fּ
  // constructor(...args: any[]) {
  //   super();

  //   switch (args.length) {
  //     case 1:
  //       Object.assign(this, args[0]);
  //       break;
  //     case 3:
  //     case 4:
  //       const [r, g, b, a] = args;

  //       this.r = r.twoDecimals();
  //       this.g = g.twoDecimals();
  //       this.b = b.twoDecimals();
  //       this.a = a?.threeDecimals?.() ?? 1;
  //       break;
  //   }
  // }

  constructor(r: number, g: number, b: number, a = 1) {
    this.r = r.twoDecimals();
    this.g = g.twoDecimals();
    this.b = b.twoDecimals();
    this.a = a?.threeDecimals?.() ?? 1;
  }

  r: number;
  g: number;
  b: number;
  a: number;

  //#region P5 methods
  fill(context: RenderContext) {
    context.d2.fillStyle = this.string;

    return this;
  }

  amplify(x: number) {
    return new RGBA(
      Math.min(this.r * x, 255),
      Math.min(this.g * x, 255),
      Math.min(this.b * x, 255),
      this.a,
    );
  }

  stroke(context: RenderContext) {
    context.d2.strokeStyle = this.string;

    return this;
  }
  //#endregion

  invert() {
    return new RGBA(255 - this.r, 255 - this.g, 255 - this.b, this.a);
  }

  //#region Setter methods, for chaining
  // Same as `setAlpha`, for readability
  setOpacity(opacity: number) {
    return this.setAlpha(opacity);
  }

  setAlpha(alpha: number) {
    if (!alpha) return this;

    return new RGBA(this.r, this.g, this.b, alpha);
  }

  //#endregion

  //#region Properties
  // Same as alpha, for readability
  get opacity() {
    return this.a;
  }

  // Same as alpha, for readability
  set opacity(opacity: number) {
    this.a = opacity;
  }

  // Same as `a`, for readability
  get alpha() {
    return this.a;
  }

  // Same as `a`, for readability
  set alpha(alpha: number) {
    this.a = alpha;
  }
  //#endregion

  //#region Conversions
  get object() {
    return { r: this.r, g: this.g, b: this.b, a: this.a };
  }

  get array() {
    return [this.r, this.g, this.b, this.a];
  }

  get string() {
    return 'rgba(' + this.r + ',' + this.g + ',' + this.b + ',' + this.a + ')';
  }

  get hex() {
    return rgbaToHex(this.r, this.g, this.b, this.a);
  }

  get hsla(): [number, number, number, number] {
    let { r, g, b, a } = this;

    return rgbaToHsla(r, g, b, a);
  }

  get hslaString() {
    const [h, s, l, a] = this.hsla;

    return 'hsla(' + h + ',' + s + '%,' + l + '%,' + a + ')';
  }
  //#endregion

  //#region State checks
  get isMonotonic() {
    return (
      Math.abs(this.r - this.g) < 50 &&
      Math.abs(this.g - this.b) < 50 &&
      Math.abs(this.r - this.b) < 50
    );
  }

  get isDark(): boolean {
    return this.r * 0.299 + this.g * 0.587 + this.b * 0.114 < 186;
  }
  //#endregion

  //#region Color operations
  lighten(amount: number): RGBA {
    return new RGBA(
      Math.min(this.r + amount),
      Math.min(this.g + amount),
      Math.min(this.b + amount),
      this.a,
    );
  }

  darken(amount: number): RGBA {
    return new RGBA(
      Math.max(this.r - amount, 0),
      Math.max(this.g - amount, 0),
      Math.max(this.b - amount, 0),
      this.a,
    );
  }

  complement(): RGBA {
    return new RGBA(255 - this.r, 255 - this.g, 255 - this.b, this.a);
  }
  //#endregion

  //#region Static utility methods
  private static _cache: { [key: string]: RGBA } = {};
  static resolve(color: ColorParam): RGBA {
    if (!color) return null;

    if (color instanceof RGBA) return color;

    if (typeof color != 'string') return null;

    if (RGBA._cache[color]) return RGBA._cache[color];

    if (color.startsWith('rgba')) return (RGBA._cache[color] = RGBA.fromRGBAString(color));
    else if (color.startsWith('rgb')) return (RGBA._cache[color] = RGBA.fromRGBString(color));
    else if (color.startsWith('#')) return (RGBA._cache[color] = RGBA.fromHex(color));
    else return (RGBA._cache[color] = ColorRGBAs[color.toLowerCase()]);
  }

  static fromHSLA(h: number, s: number, l: number, a = 1): RGBA {
    const { r, g, b } = hslaToRgba(h, s, l);

    return new RGBA(r * 255, g * 255, b * 255, a);
  }

  static fromHex(hex: string): RGBA {
    const { r, g, b, a } = hexToRgba(hex);

    return new RGBA(r, g, b, a);
  }

  static fromRGBString(rgb: string): RGBA {
    const match = rgb.match(/rgb\((\d{1,3}), (\d{1,3}), (\d{1,3})\)/);
    if (!match) throw new Error('Invalid RGBA string');

    const [, r, g, b, a] = match.map(Number);
    return new RGBA(r, g, b, a);
  }

  static fromRGBAString(rgba: string): RGBA {
    const match = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+),\s*(\d+(\.\d+)?)\)/);
    if (!match) throw new Error('Invalid RGBA string');

    const [, r, g, b, a] = match.map(Number);
    return new RGBA(r, g, b, a);
  }
  //#endregion
}

// registerPrimitiveType(RGBA);

export const ColorRGBAs: { [key in Lowercase<ColorNames>]: RGBA } = {
  aliceblue: new RGBA(240, 248, 255),
  antiquewhite: new RGBA(250, 235, 215),
  aqua: new RGBA(0, 255, 255),
  aquamarine: new RGBA(127, 255, 212),
  azure: new RGBA(240, 255, 255),
  beige: new RGBA(245, 245, 220),
  bisque: new RGBA(255, 228, 196),
  black: new RGBA(0, 0, 0),
  blanchedalmond: new RGBA(255, 235, 205),
  blue: new RGBA(0, 0, 255),
  blueviolet: new RGBA(138, 43, 226),
  brown: new RGBA(165, 42, 42),
  burlywood: new RGBA(222, 184, 135),
  cadetblue: new RGBA(95, 158, 160),
  chartreuse: new RGBA(127, 255, 0),
  chocolate: new RGBA(210, 105, 30),
  coral: new RGBA(255, 127, 80),
  cornflowerblue: new RGBA(100, 149, 237),
  cornsilk: new RGBA(255, 248, 220),
  crimson: new RGBA(220, 20, 60),
  cyan: new RGBA(0, 255, 255),
  darkblue: new RGBA(0, 0, 139),
  darkcyan: new RGBA(0, 139, 139),
  darkgoldenrod: new RGBA(184, 134, 11),
  darkgray: new RGBA(169, 169, 169),
  darkgrey: new RGBA(169, 169, 169),
  darkgreen: new RGBA(0, 100, 0),
  darkkhaki: new RGBA(189, 183, 107),
  darkmagenta: new RGBA(139, 0, 139),
  darkolivegreen: new RGBA(85, 107, 47),
  darkorange: new RGBA(255, 140, 0),
  darkorchid: new RGBA(153, 50, 204),
  darkred: new RGBA(139, 0, 0),
  darksalmon: new RGBA(233, 150, 122),
  darkseagreen: new RGBA(143, 188, 143),
  darkslateblue: new RGBA(72, 61, 139),
  darkslategray: new RGBA(47, 79, 79),
  darkslategrey: new RGBA(47, 79, 79),
  darkturquoise: new RGBA(0, 206, 209),
  darkviolet: new RGBA(148, 0, 211),
  deeppink: new RGBA(255, 20, 147),
  deepskyblue: new RGBA(0, 191, 255),
  dimgray: new RGBA(105, 105, 105),
  dimgrey: new RGBA(105, 105, 105),
  dodgerblue: new RGBA(30, 144, 255),
  firebrick: new RGBA(178, 34, 34),
  floralwhite: new RGBA(255, 250, 240),
  forestgreen: new RGBA(34, 139, 34),
  fuchsia: new RGBA(255, 0, 255),
  gainsboro: new RGBA(220, 220, 220),
  ghostwhite: new RGBA(248, 248, 255),
  gold: new RGBA(255, 215, 0),
  goldenrod: new RGBA(218, 165, 32),
  gray: new RGBA(128, 128, 128),
  grey: new RGBA(128, 128, 128),
  green: new RGBA(0, 128, 0),
  greenyellow: new RGBA(173, 255, 47),
  honeydew: new RGBA(240, 255, 240),
  hotpink: new RGBA(255, 105, 180),
  indianred: new RGBA(205, 92, 92),
  indigo: new RGBA(75, 0, 130),
  ivory: new RGBA(255, 255, 240),
  khaki: new RGBA(240, 230, 140),
  lavender: new RGBA(230, 230, 250),
  lavenderblush: new RGBA(255, 240, 245),
  lawngreen: new RGBA(124, 252, 0),
  lemonchiffon: new RGBA(255, 250, 205),
  lightblue: new RGBA(173, 216, 230),
  lightcoral: new RGBA(240, 128, 128),
  lightcyan: new RGBA(224, 255, 255),
  lightgoldenrodyellow: new RGBA(250, 250, 210),
  lightgray: new RGBA(211, 211, 211),
  lightgrey: new RGBA(211, 211, 211),
  lightgreen: new RGBA(144, 238, 144),
  lightpink: new RGBA(255, 182, 193),
  lightsalmon: new RGBA(255, 160, 122),
  lightseagreen: new RGBA(32, 178, 170),
  lightskyblue: new RGBA(135, 206, 250),
  lightslategray: new RGBA(119, 136, 153),
  lightslategrey: new RGBA(119, 136, 153),
  lightsteelblue: new RGBA(176, 196, 222),
  lightyellow: new RGBA(255, 255, 224),
  lime: new RGBA(0, 255, 0),
  limegreen: new RGBA(50, 205, 50),
  linen: new RGBA(250, 240, 230),
  magenta: new RGBA(255, 0, 255),
  maroon: new RGBA(128, 0, 0),
  mediumaquamarine: new RGBA(102, 205, 170),
  mediumblue: new RGBA(0, 0, 205),
  mediumorchid: new RGBA(186, 85, 211),
  mediumpurple: new RGBA(147, 112, 219),
  mediumseagreen: new RGBA(60, 179, 113),
  mediumslateblue: new RGBA(123, 104, 238),
  mediumspringgreen: new RGBA(0, 250, 154),
  mediumturquoise: new RGBA(72, 209, 204),
  mediumvioletred: new RGBA(199, 21, 133),
  midnightblue: new RGBA(25, 25, 112),
  mintcream: new RGBA(245, 255, 250),
  mistyrose: new RGBA(255, 228, 225),
  moccasin: new RGBA(255, 228, 181),
  navajowhite: new RGBA(255, 222, 173),
  navy: new RGBA(0, 0, 128),
  oldlace: new RGBA(253, 245, 230),
  olive: new RGBA(128, 128, 0),
  olivedrab: new RGBA(107, 142, 35),
  orange: new RGBA(255, 165, 0),
  orangered: new RGBA(255, 69, 0),
  orchid: new RGBA(218, 112, 214),
  palegoldenrod: new RGBA(238, 232, 170),
  palegreen: new RGBA(152, 251, 152),
  paleturquoise: new RGBA(175, 238, 238),
  palevioletred: new RGBA(219, 112, 147),
  papayawhip: new RGBA(255, 239, 213),
  peachpuff: new RGBA(255, 218, 185),
  peru: new RGBA(205, 133, 63),
  pink: new RGBA(255, 192, 203),
  plum: new RGBA(221, 160, 221),
  powderblue: new RGBA(176, 224, 230),
  purple: new RGBA(128, 0, 128),
  red: new RGBA(255, 0, 0),
  rosybrown: new RGBA(188, 143, 143),
  royalblue: new RGBA(65, 105, 225),
  saddlebrown: new RGBA(139, 69, 19),
  salmon: new RGBA(250, 128, 114),
  sandybrown: new RGBA(244, 164, 96),
  seagreen: new RGBA(46, 139, 87),
  seashell: new RGBA(255, 245, 238),
  sienna: new RGBA(160, 82, 45),
  silver: new RGBA(192, 192, 192),
  skyblue: new RGBA(135, 206, 235),
  slateblue: new RGBA(106, 90, 205),
  slategray: new RGBA(112, 128, 144),
  slategrey: new RGBA(112, 128, 144),
  snow: new RGBA(255, 250, 250),
  springgreen: new RGBA(0, 255, 127),
  steelblue: new RGBA(70, 130, 180),
  tan: new RGBA(210, 180, 140),
  teal: new RGBA(0, 128, 128),
  thistle: new RGBA(216, 191, 216),
  tomato: new RGBA(255, 99, 71),
  turquoise: new RGBA(64, 224, 208),
  violet: new RGBA(238, 130, 238),
  wheat: new RGBA(245, 222, 179),
  white: new RGBA(255, 255, 255),
  whitesmoke: new RGBA(245, 245, 245),
  yellow: new RGBA(255, 255, 0),
  yellowgreen: new RGBA(154, 205, 50),
};
