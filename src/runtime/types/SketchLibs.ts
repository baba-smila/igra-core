import * as Tone from 'tone';
import * as Three from 'three';
import p5 from 'p5';

export type TONE = typeof Tone;
export type THREE = typeof Three;
export type P5 = typeof p5;

export type ThreeRendererCtor = <T extends THREE>(
  three: T,
) => InstanceType<T['WebGLRenderer']>;
export type ToneContextCtor = <T extends TONE>(
  tone: T,
) => InstanceType<T['Context']>;

export type AttachLibFunction = {
  <T extends THREE>(three: T): InstanceType<T['WebGLRenderer']>;
  <T extends TONE>(tone: T): InstanceType<T['Context']>;
};
