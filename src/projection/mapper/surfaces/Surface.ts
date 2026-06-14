// import Draggable from './Draggable.js';
// import { getRandomizedColor } from '../helpers.js';
// import { pMapper } from '../ProjectionMapper.js';
// import p5 from 'p5';

// abstract class Surface extends Draggable {
//   id: number;
//   w: number;
//   h: number;
//   res: number;
//   type: string;
//   controlPointColor: p5.Color;
//   buffer: p5.Graphics;

//   constructor(
//     id: number,
//     w: number,
//     h: number,
//     res: number,
//     type: string,
//     buffer: p5.Graphics,
//     pInst: p5,
//   ) {
//     super(pInst, 0, 0);
//     this.w = this.pInst.constrain(w, 0, this.pInst.width);
//     this.h = this.pInst.constrain(h, 0, this.pInst.height);
//     this.id = id;
//     this.res = Math.floor(res);
//     this.type = type;
//     this.controlPointColor = getRandomizedColor(this.id, this.type, this.pInst);
//     this.buffer = buffer;
//   }

//   isMouseOver(): boolean {
//     throw new Error('Method not implemented.');
//   }

//   selectSurface() {
//     throw new Error('Method not implemented.');
//   }

//   selectPoints() {
//     throw new Error('Method not implemented.');
//   }

//   load(data: any) {
//     throw new Error('Method not implemented.');
//   }

//   getJson(): any {
//     throw new Error('Method not implemented.');
//   }

//   displayControlPoints() {
//     throw new Error('Method not implemented.');
//   }

//   getMutedControlColor(col: p5.Color = this.controlPointColor): p5.Color {
//     return this.pInst.color(
//       this.pInst.red(col),
//       this.pInst.green(col),
//       this.pInst.blue(col),
//       50,
//     );
//   }

//   display(col: p5.Color = this.pInst.color('black')): void {
//     this.buffer.background(col);
//     this.displayTexture(this.buffer);
//   }

//   displaySurface(
//     isUV: boolean = true,
//     tX: number = 0,
//     tY: number = 0,
//     tW: number = 1,
//     tH: number = 1,
//   ): void {
//     console.warn('should be overriding with specific geometry...');
//   }

//   displaySketch(
//     sketch: (buffer: p5.Graphics) => void,
//     tX: number = 0,
//     tY: number = 0,
//     texW: number = 0,
//     texH: number = 0,
//   ): void {
//     this.buffer.clear();
//     this.buffer.push();
//     sketch(this.buffer);
//     this.buffer.pop();
//     this.displayTexture(this.buffer, tX, tY, texW, texH);
//   }

//   displayTexture(
//     tex: p5.Graphics,
//     tX: number = 0,
//     tY: number = 0,
//     texW: number = 0,
//     texH: number = 0,
//   ): void {
//     if (!tex || tex.width <= 0 || tex.height <= 0) return;
//     if (texW <= 0) texW = tex.width;
//     if (texH <= 0) texH = tex.height;
//     const tW = tex.width / texW;
//     const tH = tex.height / texH;

//     this.pInst.push();
//     this.pInst.noStroke();
//     this.pInst.translate(this.x, this.y);
//     this.pInst.textureMode(this.pInst.IMAGE);
//     this.pInst.texture(tex);
//     this.displaySurface(true, tX, tY, tW, tH);

//     if (pMapper.calibrate) {
//       this.displayCalibration();
//     }
//     this.pInst.pop();
//   }

//   displayCalibration(): void {
//     this.pInst.push();
//     this.displayOutline();
//     this.pInst.pop();
//   }

//   displayOutline(col: p5.Color = this.controlPointColor): void {
//     this.pInst.strokeWeight(3);
//     this.pInst.stroke(col);
//     this.pInst.fill(this.getMutedControlColor());
//     this.displaySurface(false);
//   }

//   isEqual(json: { id: number; type: string }): boolean {
//     return json.id === this.id && json.type === this.type;
//   }

//   getBounds(points: { x: number; y: number }[]): {
//     x: number;
//     y: number;
//     w: number;
//     h: number;
//   } {
//     let minX = Math.floor(Math.min(...points.map((pt) => pt.x)));
//     let minY = Math.floor(Math.min(...points.map((pt) => pt.y)));
//     let maxX = Math.floor(Math.max(...points.map((pt) => pt.x)));
//     let maxY = Math.floor(Math.max(...points.map((pt) => pt.y)));

//     return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
//   }

//   setDimensions(points: { x: number; y: number }[]): void {
//     const { w, h } = this.getBounds(points);
//     this.w = w;
//     this.h = h;
//   }
// }

// export default Surface;
// // class Surface extends Draggable {
// //   // since there's a limit on WEBGL context
// //   constructor(id, w, h, res, type, buffer, pInst) {
// //     super(pInst, 0, 0);
// //     // https://github.com/processing/p5.js/issues/3736
// //     // let g = p5.Graphics.call(this, w, h, WEBGL, pInst);
// //     // g.renderContext.disable(g.renderContext.DEPTH_TEST);

// //     //  think about size of surface...
// //     this.width = this.pInst.constrain(w, 0, this.pInst.width);
// //     this.height = this.pInst.constrain(h, 0, this.pInst.height);
// //     this.id = id;
// //     this.res = Math.floor(res);
// //     this.type = type;

// //     this.controlPointColor = getRandomizedColor(this.id, this.type, this.pInst);

// //     this.buffer = buffer;
// //   }

// //   getMutedControlColor(col = this.controlPointColor) {
// //     return this.pInst.color(
// //       this.pInst.red(col),
// //       this.pInst.green(col),
// //       this.pInst.blue(col),
// //       50,
// //     );
// //   }

// //   display(col = this.pInst.color('black')) {
// //     this.buffer.background(col);
// //     this.displayTexture(this.buffer);
// //   }

// //   // override with geometry specifics
// //   displaySurface(isUV = true, tX = 0, tY = 0, tW = 1, tH = 1) {
// //     console.warn('should be overriding with specific geometry...');
// //   }

// //   displaySketch(sketch, tX = 0, tY = 0, texW = 0, texH = 0) {
// //     this.buffer.clear();
// //     this.buffer.push();
// //     // this.buffer.translate(-this.buffer.width/2, -this.buffer.height/2);
// //     // draw all textures from top left of surface
// //     sketch(this.buffer);
// //     this.buffer.pop();

// //     this.displayTexture(this.buffer, tX, tY, texW, texH);
// //   }

// //   displayTexture(tex, tX = 0, tY = 0, texW = 0, texH = 0) {
// //     if (!tex || tex.width <= 0 || tex.height <= 0) return;
// //     if (texW <= 0) texW = tex.width;
// //     if (texH <= 0) texH = tex.height;
// //     const tW = tex.width / texW;
// //     const tH = tex.height / texH;

// //     this.pInst.push();
// //     this.pInst.noStroke();
// //     this.pInst.translate(this.x, this.y);
// //     this.pInst.textureMode(this.pInst.IMAGE);
// //     this.pInst.texture(tex);
// //     this.displaySurface(true, tX, tY, tW, tH);

// //     if (pMapper.calibrate) {
// //       this.displayCalibration();
// //     }
// //     this.pInst.pop();
// //   }

// //   displayCalibration() {
// //     this.pInst.push();
// //     // why translate??
// //     // to do with the way lines overlap in z dimension?
// //     // translate(0, 0, 3);
// //     this.displayOutline();
// //     this.pInst.pop();
// //   }

// //   displayOutline(col = this.controlPointColor) {
// //     this.pInst.strokeWeight(3);
// //     this.pInst.stroke(col);
// //     this.pInst.fill(this.getMutedControlColor());
// //     this.displaySurface(false);
// //   }

// //   isEqual(json) {
// //     return json.id === this.id && json.type === this.type;
// //   }

// //   getBounds(points) {
// //     let minX = Math.floor(Math.min(...points.map((pt) => pt.x)));
// //     let minY = Math.floor(Math.min(...points.map((pt) => pt.y)));
// //     let maxX = Math.floor(Math.max(...points.map((pt) => pt.x)));
// //     let maxY = Math.floor(Math.max(...points.map((pt) => pt.y)));

// //     return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
// //   }

// //   setDimensions(points) {
// //     const { w, h } = this.getBounds(points);
// //     this.width = w;
// //     this.height = h;
// //   }
// // }

// // // TRYING OUT A NEW METHOD OF DISPLAYING TEXTURE
// // // Surface.prototype = Object.create(p5.Graphics.prototype);

// // export default Surface;
