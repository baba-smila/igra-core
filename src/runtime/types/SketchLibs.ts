import * as Tone from 'tone';
import * as Three from 'three';
import * as Pixi from 'pixi.js';
import p5 from 'p5';

export type TONE = typeof Tone;
export type THREE = typeof Three;
export type PIXI = typeof Pixi;
export type P5 = typeof p5;

// const a = Pixi satisfies IThreeRenderer;

// // Three.js
// export interface IThreeRenderer {
//   WebGLRenderer: {
//     new (options: { context: WebGLRenderingContext }): any;
//   };
// }
// export type AttachThree = <T extends THREE>(
//   three: T,
// ) => Promise<InstanceType<T['WebGLRenderer']>>;

// // Pixi.js
// export type AttachPixi = <T extends PIXI>(
//   pixi: T,
// ) => Promise<InstanceType<T['WebGLRenderer']>>;

// // Tone.js
// export type AttachTone = <T extends TONE>(
//   tone: T,
// ) => Promise<InstanceType<T['Context']>>;

// export type AttachLibFunction = {
//   <T extends THREE>(three: T): Promise<InstanceType<T['WebGLRenderer']>>;
//   <T extends TONE>(tone: T): Promise<InstanceType<T['Context']>>;
//   <T extends PIXI>(pixi: T): Promise<InstanceType<T['AbstractRenderer']>>;
// };

// export type AttachLibFunc<
//   T extends { Camera: abstract new (...args: any) => any },
// > =
//   InstanceType<T['Camera']> extends object
//     ? Promise<InstanceType<T['WebGLRenderer']>>
//     : never;

// new Pixi.WebGLRenderer({ context: gl });
