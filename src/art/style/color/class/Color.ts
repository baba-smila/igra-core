import { ColorNames } from '../colorNames.js';
import { ColorParam } from '../types.js';
import { hexToRgba, hslaToRgba, rgbaToHex, rgbaToHsla } from '../utils.js';
import '@igrajs/core/extensions/index.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
export class Color {
  constructor(r: number, g: number, b: number, a = 1) {
    this._r = r.twoDecimals();
    this._g = g.twoDecimals();
    this._b = b.twoDecimals();
    this._a = a?.threeDecimals?.() ?? 1;

    this._syncHslFromRgb();
  }

  // RGB components
  private _r: number;
  private _g: number;
  private _b: number;

  // HSL components
  private _h: number;
  private _s: number;
  private _l: number;

  // Alpha component
  private _a: number;

  get r() {
    return this._r;
  }

  set r(r: number) {
    this._r = r;
    this._syncHslFromRgb();
  }

  get g() {
    return this._g;
  }

  set g(g: number) {
    this._g = g;
    this._syncHslFromRgb();
  }

  get b() {
    return this._b;
  }

  set b(b: number) {
    this._b = b;
    this._syncHslFromRgb();
  }

  get h() {
    return this._h;
  }

  set h(h: number) {
    this._h = h;
    this._syncRgbFromHsl();
  }

  get s() {
    return this._s;
  }

  set s(s: number) {
    this._s = s;
    this._syncRgbFromHsl();
  }

  get l() {
    return this._l;
  }

  set l(l: number) {
    this._l = l;
    this._syncRgbFromHsl();
  }

  get a() {
    return this._a;
  }

  set a(a: number) {
    this._a = a;
  }

  //#region P5 methods
  fill(context: RenderContext) {
    context.d2.fillStyle = this.string;

    return this;
  }

  amplify(x: number) {
    return new Color(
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
    return new Color(255 - this.r, 255 - this.g, 255 - this.b, this.a);
  }

  //#region Setter methods, for chaining
  // Same as `setAlpha`, for readability
  withOpacity(opacity: number) {
    return this.withAlpha(opacity);
  }

  withAlpha(alpha: number) {
    if (!alpha) return this;

    return new Color(this.r, this.g, this.b, alpha);
  }

  withHue(hue: number) {
    return new Color(this.r, this.g, this.b, this.a).withHslInternal(hue, this.s, this.l);
  }

  private withHslInternal(h: number, s: number, l: number) {
    const color = new Color(this.r, this.g, this.b, this.a);
    color._h = h;
    color._s = s;
    color._l = l;
    color._syncRgbFromHsl();
    return color;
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
  lighter(amount: number): Color {
    return new Color(
      Math.min(this.r + amount),
      Math.min(this.g + amount),
      Math.min(this.b + amount),
      this.a,
    );
  }

  darker(amount: number): Color {
    return new Color(
      Math.max(this.r - amount, 0),
      Math.max(this.g - amount, 0),
      Math.max(this.b - amount, 0),
      this.a,
    );
  }
  //#endregion

  //#region Color-space sync
  // Keeps the HSL fields consistent whenever an RGB component changes
  private _syncHslFromRgb() {
    const [h, s, l] = rgbaToHsla(this._r, this._g, this._b, this._a);
    this._h = h;
    this._s = s;
    this._l = l;
  }

  // Keeps the RGB fields consistent whenever an HSL component changes
  private _syncRgbFromHsl() {
    const { r, g, b } = hslaToRgba(this._h, this._s, this._l);
    this._r = (r * 255).twoDecimals();
    this._g = (g * 255).twoDecimals();
    this._b = (b * 255).twoDecimals();
  }
  //#endregion

  //#region Static utility methods
  private static _cache: { [key: string]: Color } = {};
  static resolve(color: ColorParam): Color {
    if (!color) return null;

    if (color instanceof Color) return color;

    if (typeof color != 'string') return null;

    if (Color._cache[color]) return Color._cache[color];

    if (color.startsWith('rgba')) return (Color._cache[color] = Color.fromRGBAString(color));
    else if (color.startsWith('rgb')) return (Color._cache[color] = Color.fromRGBString(color));
    else if (color.startsWith('#')) return (Color._cache[color] = Color.fromHex(color));
    else return (Color._cache[color] = ColorRGBAs[color.toLowerCase()]);
  }

  static fromHSLA(h: number, s: number, l: number, a = 1): Color {
    const { r, g, b } = hslaToRgba(h, s, l);

    return new Color(r * 255, g * 255, b * 255, a);
  }

  static fromHex(hex: string): Color {
    const { r, g, b, a } = hexToRgba(hex);

    return new Color(r, g, b, a);
  }

  static fromRGBString(rgb: string): Color {
    const match = rgb.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (!match) throw new Error('Invalid RGBA string');

    const [, r, g, b] = match.map(Number);
    return new Color(r, g, b);
  }

  static fromRGBAString(rgba: string): Color {
    const match = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+),\s*(\d+(\.\d+)?)\)/);
    if (!match) throw new Error('Invalid RGBA string');

    const [, r, g, b, a] = match.map(Number);
    return new Color(r, g, b, a);
  }
  //#endregion
}

// registerPrimitiveType(RGBA);

export const ColorRGBAs: { [key in Lowercase<ColorNames>]: Color } = {
  aliceblue: new Color(240, 248, 255),
  antiquewhite: new Color(250, 235, 215),
  aqua: new Color(0, 255, 255),
  aquamarine: new Color(127, 255, 212),
  azure: new Color(240, 255, 255),
  beige: new Color(245, 245, 220),
  bisque: new Color(255, 228, 196),
  black: new Color(0, 0, 0),
  blanchedalmond: new Color(255, 235, 205),
  blue: new Color(0, 0, 255),
  blueviolet: new Color(138, 43, 226),
  brown: new Color(165, 42, 42),
  burlywood: new Color(222, 184, 135),
  cadetblue: new Color(95, 158, 160),
  chartreuse: new Color(127, 255, 0),
  chocolate: new Color(210, 105, 30),
  coral: new Color(255, 127, 80),
  cornflowerblue: new Color(100, 149, 237),
  cornsilk: new Color(255, 248, 220),
  crimson: new Color(220, 20, 60),
  cyan: new Color(0, 255, 255),
  darkblue: new Color(0, 0, 139),
  darkcyan: new Color(0, 139, 139),
  darkgoldenrod: new Color(184, 134, 11),
  darkgray: new Color(169, 169, 169),
  darkgrey: new Color(169, 169, 169),
  darkgreen: new Color(0, 100, 0),
  darkkhaki: new Color(189, 183, 107),
  darkmagenta: new Color(139, 0, 139),
  darkolivegreen: new Color(85, 107, 47),
  darkorange: new Color(255, 140, 0),
  darkorchid: new Color(153, 50, 204),
  darkred: new Color(139, 0, 0),
  darksalmon: new Color(233, 150, 122),
  darkseagreen: new Color(143, 188, 143),
  darkslateblue: new Color(72, 61, 139),
  darkslategray: new Color(47, 79, 79),
  darkslategrey: new Color(47, 79, 79),
  darkturquoise: new Color(0, 206, 209),
  darkviolet: new Color(148, 0, 211),
  deeppink: new Color(255, 20, 147),
  deepskyblue: new Color(0, 191, 255),
  dimgray: new Color(105, 105, 105),
  dimgrey: new Color(105, 105, 105),
  dodgerblue: new Color(30, 144, 255),
  firebrick: new Color(178, 34, 34),
  floralwhite: new Color(255, 250, 240),
  forestgreen: new Color(34, 139, 34),
  fuchsia: new Color(255, 0, 255),
  gainsboro: new Color(220, 220, 220),
  ghostwhite: new Color(248, 248, 255),
  gold: new Color(255, 215, 0),
  goldenrod: new Color(218, 165, 32),
  gray: new Color(128, 128, 128),
  grey: new Color(128, 128, 128),
  green: new Color(0, 128, 0),
  greenyellow: new Color(173, 255, 47),
  honeydew: new Color(240, 255, 240),
  hotpink: new Color(255, 105, 180),
  indianred: new Color(205, 92, 92),
  indigo: new Color(75, 0, 130),
  ivory: new Color(255, 255, 240),
  khaki: new Color(240, 230, 140),
  lavender: new Color(230, 230, 250),
  lavenderblush: new Color(255, 240, 245),
  lawngreen: new Color(124, 252, 0),
  lemonchiffon: new Color(255, 250, 205),
  lightblue: new Color(173, 216, 230),
  lightcoral: new Color(240, 128, 128),
  lightcyan: new Color(224, 255, 255),
  lightgoldenrodyellow: new Color(250, 250, 210),
  lightgray: new Color(211, 211, 211),
  lightgrey: new Color(211, 211, 211),
  lightgreen: new Color(144, 238, 144),
  lightpink: new Color(255, 182, 193),
  lightsalmon: new Color(255, 160, 122),
  lightseagreen: new Color(32, 178, 170),
  lightskyblue: new Color(135, 206, 250),
  lightslategray: new Color(119, 136, 153),
  lightslategrey: new Color(119, 136, 153),
  lightsteelblue: new Color(176, 196, 222),
  lightyellow: new Color(255, 255, 224),
  lime: new Color(0, 255, 0),
  limegreen: new Color(50, 205, 50),
  linen: new Color(250, 240, 230),
  magenta: new Color(255, 0, 255),
  maroon: new Color(128, 0, 0),
  mediumaquamarine: new Color(102, 205, 170),
  mediumblue: new Color(0, 0, 205),
  mediumorchid: new Color(186, 85, 211),
  mediumpurple: new Color(147, 112, 219),
  mediumseagreen: new Color(60, 179, 113),
  mediumslateblue: new Color(123, 104, 238),
  mediumspringgreen: new Color(0, 250, 154),
  mediumturquoise: new Color(72, 209, 204),
  mediumvioletred: new Color(199, 21, 133),
  midnightblue: new Color(25, 25, 112),
  mintcream: new Color(245, 255, 250),
  mistyrose: new Color(255, 228, 225),
  moccasin: new Color(255, 228, 181),
  navajowhite: new Color(255, 222, 173),
  navy: new Color(0, 0, 128),
  oldlace: new Color(253, 245, 230),
  olive: new Color(128, 128, 0),
  olivedrab: new Color(107, 142, 35),
  orange: new Color(255, 165, 0),
  orangered: new Color(255, 69, 0),
  orchid: new Color(218, 112, 214),
  palegoldenrod: new Color(238, 232, 170),
  palegreen: new Color(152, 251, 152),
  paleturquoise: new Color(175, 238, 238),
  palevioletred: new Color(219, 112, 147),
  papayawhip: new Color(255, 239, 213),
  peachpuff: new Color(255, 218, 185),
  peru: new Color(205, 133, 63),
  pink: new Color(255, 192, 203),
  plum: new Color(221, 160, 221),
  powderblue: new Color(176, 224, 230),
  purple: new Color(128, 0, 128),
  red: new Color(255, 0, 0),
  rosybrown: new Color(188, 143, 143),
  royalblue: new Color(65, 105, 225),
  saddlebrown: new Color(139, 69, 19),
  salmon: new Color(250, 128, 114),
  sandybrown: new Color(244, 164, 96),
  seagreen: new Color(46, 139, 87),
  seashell: new Color(255, 245, 238),
  sienna: new Color(160, 82, 45),
  silver: new Color(192, 192, 192),
  skyblue: new Color(135, 206, 235),
  slateblue: new Color(106, 90, 205),
  slategray: new Color(112, 128, 144),
  slategrey: new Color(112, 128, 144),
  snow: new Color(255, 250, 250),
  springgreen: new Color(0, 255, 127),
  steelblue: new Color(70, 130, 180),
  tan: new Color(210, 180, 140),
  teal: new Color(0, 128, 128),
  thistle: new Color(216, 191, 216),
  tomato: new Color(255, 99, 71),
  turquoise: new Color(64, 224, 208),
  violet: new Color(238, 130, 238),
  wheat: new Color(245, 222, 179),
  white: new Color(255, 255, 255),
  whitesmoke: new Color(245, 245, 245),
  yellow: new Color(255, 255, 0),
  yellowgreen: new Color(154, 205, 50),
};
