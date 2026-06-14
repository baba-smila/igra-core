// import p5 from 'p5';
// import { ColorNames } from './colorNames.js';
// import { ColorParam } from './types.js';
// import { hslaToRgba, rgbaToHsla, rgbaToHex } from './utils.js';
// import '@igrajs/core/extensions/index.js';

// export type Color = ColorNames | Lowercase<ColorNames> | `#${string}` | string;

// export class HSLA {
//     constructor(h: number, s: string, l: string, a = 1) {
//         this.h = h;
//         this.s = s;
//         this.l = l;
//         this.a = a;
//     }

//     h: number;
//     s: string;
//     l: string;
//     a: number;

//     private numerical() {
//         return [this.h, parseInt(this.s), parseInt(this.l), this.a];
//     }

//     //#region P5 methods
//     fill(p: p5) {
//         const [h, s, l, a] = this.numerical();
//         const { r, g, b } = hslaToRgba(h, s, l, a);
//         p.fill(r * 255, g * 255, b * 255, this.a * 255);

//         return this;
//     }

//     // TODO: Break this
//     stroke(p: p5) {
//         const [h, s, l, a] = this.numerical();
//         const { r, g, b } = hslaToRgba(h, s, l, a);
//         p.stroke(r * 255, g * 255, b * 255, this.a * 255);

//         return this;
//     }
//     //#endregion

//     invert() {
//         return new HSLA((this.h + 180) % 360, this.s, this.l, this.a);
//     }

//     //#region Setter methods, for chaining
//     setOpacity(opacity: number) {
//         return this.setAlpha(opacity);
//     }

//     setAlpha(alpha: number) {
//         if (!alpha) return this;

//         return new HSLA(this.h, this.s, this.l, alpha);
//     }
//     //#endregion

//     //#region Properties
//     get opacity() {
//         return this.a;
//     }

//     set opacity(opacity: number) {
//         this.a = opacity;
//     }

//     get alpha() {
//         return this.a;
//     }

//     set alpha(alpha: number) {
//         this.a = alpha;
//     }
//     //#endregion

//     //#region Conversions
//     get object() {
//         return { h: this.h, s: this.s, l: this.l, a: this.a };
//     }

//     get array() {
//         return [this.h, this.s, this.l, this.a];
//     }

//     get string() {
//         return `hsla(${this.h},${this.s}%,${this.l}%,${this.a})`;
//     }

//     get rgba() {
//         const { r, g, b } = hslaToRgba(this.h, this.s, this.l);
//         return {
//             r, g, b, a: this.a
//         }
//     }

//     get rgbaString() {
//         const { h, s, l, a } = this.rgba;
//         return `rgba(${h},${s},${l},${a})`;
//     }

//     get hex() {
//         const { h, s, l, a } = this.rgba;
//         return rgbaToHex(h, s, l, a);
//     }
//     //#endregion

//     //#region State checks
//     get isMonotonic() {
//         const { h, s, l } = this.rgba;
//         return (
//             Math.abs(h - s) < 50 &&
//             Math.abs(s - l) < 50 &&
//             Math.abs(h - l) < 50
//         );
//     }

//     get isDark(): boolean {
//         const { h, s, l } = this.rgba;
//         return h * 0.299 + s * 0.587 + l * 0.114 < 186;
//     }
//     //#endregion

//     //#region Color operations
//     lighten(amount: number): HSLA {
//         return new HSLA(this.h, this.s, Math.min(this.l + amount, 100), this.a);
//     }

//     darken(amount: number): HSLA {
//         return new HSLA(this.h, this.s, Math.max(this.l - amount, 0), this.a);
//     }

//     complement(): HSLA {
//         return new HSLA((this.h + 180) % 360, this.s, this.l, this.a);
//     }
//     //#endregion

//     //#region Static utility methods
//     private static _cache: { [key: string]: HSLA } = {};
//     static resolve(color: ColorParam): HSLA {
//         if (!color) return null;

//         if (color instanceof HSLA) return color;

//         if (typeof color != 'string') return null;

//         if (HSLA._cache[color]) return HSLA._cache[color];

//         if (color.startsWith('hsla'))
//             return (HSLA._cache[color] = HSLA.fromHSLAString(color));
//         else if (color.startsWith('hsl'))
//             return (HSLA._cache[color] = HSLA.fromHSLString(color));
//         else return null;
//     }

//     static fromHSLAString(hsla: string): HSLA {
//         const match = hsla.match(
//             /hsla?\((\d+),\s*(\d+)%,\s*(\d+)%,\s*(\d+(\.\d+)?)\)/,
//         );
//         if (!match) throw new Error('Invalid HSLA string');

//         const [, h, s, l, a] = match.map(Number);
//         return new HSLA(h, s, l, a);
//     }

//     static fromHSLString(hsl: string): HSLA {
//         const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
//         if (!match) throw new Error('Invalid HSL string');

//         const [, h, s, l] = match.map(Number);
//         return new HSLA(h, `${s}%`, `${l}%`, 1);
//     }
//     //#endregion
// }

// export const ColorHSLAs: { [key in Lowercase<ColorNames>]: HSLA } = {
//     aliceblue: new HSLA(208, "100%", "97%"),
//     antiquewhite: new HSLA(34, "78%", "91%"),
//     aqua: new HSLA(180, "100%", "50%"),
//     aquamarine: new HSLA(160, "100%", "75%"),
//     azure: new HSLA(180, "100%", "97%"),
//     beige: new HSLA(60, "56%", "91%"),
//     bisque: new HSLA(33, "100%", "88%"),
//     black: new HSLA(0, "0%", "0%"),
//     blanchedalmond: new HSLA(36, "100%", "90%"),
//     blue: new HSLA(240, "100%", "50%"),
//     blueviolet: new HSLA(271, "76%", "53%"),
//     brown: new HSLA(0, "59%", "41%"),
//     burlywood: new HSLA(34, "57%", "70%"),
//     cadetblue: new HSLA(182, "25%", "50%"),
//     chartreuse: new HSLA(90, "100%", "50%"),
//     chocolate: new HSLA(25, "75%", "47%"),
//     coral: new HSLA(16, "100%", "66%"),
//     cornflowerblue: new HSLA(219, "79%", "66%"),
//     cornsilk: new HSLA(48, "100%", "93%"),
//     crimson: new HSLA(348, "83%", "47%"),
//     cyan: new HSLA(180, "100%", "50%"),
//     darkblue: new HSLA(240, "100%", "27%"),
//     darkcyan: new HSLA(180, "100%", "27%"),
//     darkgoldenrod: new HSLA(43, "89%", "38%"),
//     darkgray: new HSLA(0, "0%", "66%"),
//     darkgrey: new HSLA(0, "0%", "66%"),
//     darkgreen: new HSLA(120, "100%", "20%"),
//     darkkhaki: new HSLA(56, "38%", "58%"),
// };
