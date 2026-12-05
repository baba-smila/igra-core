import * as Tone from 'tone';
import * as Three from 'three';
// import * as Pixi from 'pixi.js';

// export type PIXI = typeof Pixi;
export type TONE = typeof Tone;
export type THREE = typeof Three;
export interface P5 {
  ////////////////////////
  // LIFECYCLE
  ////////////////////////
  setup?: () => void;
  draw?: () => void;
  preload?: () => void;
  windowResized?(): void;
  remove(): void;
  redraw(): void;
  isLooping(): boolean;
  loop(): void;
  noLoop(): void;

  ////////////////////////
  // CANVAS
  ////////////////////////
  createCanvas(w: number, h: number, renderer?: number): void;
  resizeCanvas(w: number, h: number, noRedraw?: boolean): void;
  noCanvas(): void;
  clear(): void;
  background(...args: any[]): void;
  frameRate(fps?: number): number;
  width: number;
  height: number;

  ////////////////////////
  // SHAPE (2D + 3D)
  ////////////////////////
  point(x: number, y: number): void;
  line(x1: number, y1: number, x2: number, y2: number): void;
  rect(x: number, y: number, w: number, h: number): void;
  square(x: number, y: number, s: number): void;
  ellipse(x: number, y: number, w: number, h: number): void;
  circle(x: number, y: number, d: number): void;
  triangle(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
  quad(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    x4: number,
    y4: number,
  ): void;

  beginShape(mode?: number): void;
  endShape(mode?: number): void;
  vertex(x: number, y: number, z?: number): void;
  normal(x: number, y: number, z?: number): void;
  texture(tex: any): void;
  textureMode(mode: number): void;
  textureWrap(wrap: number): void;

  ////////////////////////
  // TRANSFORMS
  ////////////////////////
  push(): void;
  pop(): void;
  translate(x: number, y: number, z?: number): void;
  rotate(angle: number): void;
  rotateX(angle: number): void;
  rotateY(angle: number): void;
  rotateZ(angle: number): void;
  scale(x: number, y?: number, z?: number): void;
  shearX(angle: number): void;
  shearY(angle: number): void;

  ////////////////////////
  // MATH
  ////////////////////////
  abs(n: number): number;
  ceil(n: number): number;
  floor(n: number): number;
  round(n: number): number;
  sq(n: number): number;
  sqrt(n: number): number;
  constrain(n: number, low: number, high: number): number;
  dist(x1: number, y1: number, z1?: number, x2?: number, y2?: number, z2?: number): number;
  lerp(start: number, stop: number, amt: number): number;
  norm(n: number, start: number, stop: number): number;
  max(...nums: number[]): number;
  min(...nums: number[]): number;
  pow(base: number, exp: number): number;

  // angle
  angleMode(mode: number): void;
  radians(deg: number): number;
  degrees(rad: number): number;

  cos(angle: number): number;
  sin(angle: number): number;
  tan(angle: number): number;
  atan2(y: number, x: number): number;
  acos(n: number): number;
  asin(n: number): number;
  atan(n: number): number;

  // random / noise
  random(min: number, max?: number): number;
  randomGaussian(): number;
  randomSeed(seed: number): void;
  noise(x: number, y?: number, z?: number): number;
  noiseDetail(lod: number, falloff?: number): void;
  noiseSeed(seed: number): void;

  ////////////////////////
  // COLOR
  ////////////////////////
  color(...args: any[]): any;
  fill(...args: any[]): void;
  noFill(): void;
  stroke(...args: any[]): void;
  noStroke(): void;
  strokeWeight(w: number): void;
  colorMode(
    mode: number,
    range1?: number,
    range2?: number,
    range3?: number,
    alphaRange?: number,
  ): void;

  ////////////////////////
  // IMAGE & PIXELS
  ////////////////////////
  loadImage(path: string, cb?: (img: any) => void, errCb?: () => void): any;
  image(img: any, x: number, y: number, w?: number, h?: number): void;
  imageMode(mode: number): void;
  createImage(w: number, h: number): any;
  saveCanvas(name: string, ext: string): void;
  saveFrames(name: string, ext: string, duration: number, fps: number, cb?: () => void): void;
  // pixels
  loadPixels(): void;
  updatePixels(): void;
  pixels: number[];
  pixelDensity(x?: number): number;

  ////////////////////////
  // DOM
  ////////////////////////
  select(selector: string): any;
  selectAll(selector: string): any;
  removeElements(): void;
  createDiv(content?: string): any;
  createP(content?: string): any;
  createSpan(content?: string): any;
  createButton(label: string): any;
  createCheckbox(label: string, checked?: boolean): any;
  createRadio(label: string): any;
  createSlider(min: number, max: number, value?: number, step?: number): any;
  createSelect(): any;
  createInput(value?: string): any;
  createColorPicker(value?: string): any;
  createVideo(path: string): any;
  createAudio(path: string): any;
  createCapture(type: string): any;

  ////////////////////////
  // ENVIRONMENT
  ////////////////////////
  mouseX: number;
  mouseY: number;
  pmouseX: number;
  pmouseY: number;
  keyIsPressed: boolean;
  key: string | number;
  frameCount: number;
  deltaTime: number;
  displayWidth: number;
  displayHeight: number;
  windowWidth: number;
  windowHeight: number;
  focused: boolean;
  cursor(type?: string): void;
  noCursor(): void;

  ////////////////////////
  // DATA UTILITIES
  ////////////////////////
  append(arr: any[], elt: any): any[];
  concat(...arrays: any[][]): any[];
  reverse(arr: any[]): any[];
  shuffle(arr: any[]): any[];
  sort(arr: any[]): any[];
  splice(arr: any[], index: number, count: number, ...elts: any[]): any[];
  subset(arr: any[], start: number, len?: number): any[];

  boolean(obj: any): boolean;
  int(obj: any): number;
  float(obj: any): number;
  str(obj: any): string;
  hex(n: number, digits?: number): string;
  unhex(hex: string): number;
  char(obj: any): string;
  unchar(obj: any): number;

  clearStorage(): void;
  storeItem(key: string, value: any): void;
  getItem(key: string): any;
  removeItem(key: string): void;

  ///////////////////////
  // CONSTANTS
  ///////////////////////
  AUTO: number;
  P2D: number;
  WEBGL: number;
  WEBGL2: number;
  TWO_PI: number;
  PI: number;
  HALF_PI: number;
  QUARTER_PI: number;
  DEGREES: number;
  RADIANS: number;
  // …other documented constants :contentReference[oaicite:1]{index=1}

  //////////////////////
  // FALLBACK
  //////////////////////
  [key: string]: any;
}

////////////////////////
// VECTOR
////////////////////////
export interface P5Vector {
  x: number;
  y: number;
  z: number;
  add(v: P5Vector): P5Vector;
  sub(v: P5Vector): P5Vector;
  mult(n: number): P5Vector;
  div(n: number): P5Vector;
  mag(): number;
  normalize(): P5Vector;
  set(x: number, y: number, z?: number): void;
  toString(): string;
}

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
