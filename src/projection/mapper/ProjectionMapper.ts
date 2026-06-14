// // import QuadMap from './surfaces/QuadMap';
// // import TriMap from './surfaces/TriMap';
// // import PolyMap from './surfaces/PolyMap';
// // import LineMap from './lines/LineMap.js';
// import BezierMap from './surfaces/Bezier/BezierMap.js';

// import { getPercentWave } from './helpers.js';
// import p5 from 'p5';
// import Surface from './surfaces/Surface.js';

// export class ProjectionMapper {
//   buffer: p5.Graphics;
//   bufferWEBGL: p5.Graphics;
//   surfaces: Surface[] = [];
//   // lines: LineMap[] = [];
//   dragged: any;
//   selected: any;
//   calibrate: boolean;
//   pInst: p5 | null;
//   pMousePressed: boolean;
//   moveMode: string = 'ALL';
//   bezBuffer: p5.Graphics;
//   bezShader: p5.Shader;
//   bezierShaderLoaded: boolean;
//   lastFrame: number = -1;

//   preload(shader: p5.Shader) {
//     this.bezShader = shader;
//     this.bezierShaderLoaded = true;
//   }

//   init(w: number, h: number) {
//     if (this.bezBuffer == null) {
//       if (this.pInst) {
//         this.bufferWEBGL = this.pInst.createGraphics(w, h, this.pInst.WEBGL);
//         this.buffer = this.pInst.createGraphics(w, h);
//         this.buffer.angleMode(this.pInst.DEGREES);
//         this.bezBuffer = this.pInst.createGraphics(w, h);
//         this.initPMapperShaderStr();
//       }
//     }
//   }

//   initPMapperShaderStr() {
//     const frag = `// https://github.com/aferriss/p5jsShaderExamples
//         #ifdef GL_ES
//         precision mediump float;
//         #endif

//         varying vec2 vTexCoord;
//         uniform sampler2D texMask;
//         uniform sampler2D texImg;

//         void main() {
//           vec2 uv = vTexCoord;
//           uv.y = 1.0 - uv.y;
//           vec4 maskT = texture2D(texMask, uv);
//           vec4 imgT = texture2D(texImg, uv);
//           float gray = (maskT.r + maskT.g + maskT.b) / 3.0;
//           float threshR = imgT.r * gray;
//           float threshG = imgT.g * gray;
//           float threshB = imgT.b * gray;
//           vec3 thresh = vec3(threshR, threshG, threshB);
//           gl_FragColor = vec4(thresh, gray);
//         }`;
//     const vert = `// vert file and comments from adam ferriss
//         // https://github.com/aferriss/p5jsShaderExamples

//         #ifdef GL_ES
//         precision mediump float;
//         #endif

//         attribute vec3 aPosition;
//         attribute vec2 aTexCoord;
//         varying vec2 vTexCoord;

//         void main() {
//           vTexCoord = aTexCoord;
//           vec4 positionVec4 = vec4(aPosition, 1.0);
//           positionVec4.xy = positionVec4.xy * 2.0 - 1.0;
//           gl_Position = positionVec4;
//         }`;

//     if (this.bufferWEBGL) {
//       this.bezShader = this.bufferWEBGL.createShader(vert, frag);
//       this.bezierShaderLoaded = true;
//     }
//   }

//   // createLineMap(
//   //   x0: number = 0,
//   //   y0: number = 0,
//   //   x1: number = 0,
//   //   y1: number = 0,
//   // ) {
//   //   if (this.pInst) {
//   //     if (x0 == 0 && y0 == 0 && x1 == 0 && y1 == 0) {
//   //       x1 = 200;
//   //       y0 = 30 * this.lines.length;
//   //       y1 = 30 * this.lines.length;
//   //     }
//   //     const l = new LineMap(x0, y0, x1, y1, this.lines.length, this.pInst);
//   //     this.lines.push(l);
//   //     return l;
//   //   }
//   // }

//   // createPolyMap(numPoints: number = 3) {
//   //   if (this.pInst && this.buffer) {
//   //     if (numPoints < 3) numPoints = 3;
//   //     const s = new PolyMap(
//   //       this.surfaces.length,
//   //       numPoints,
//   //       this.buffer,
//   //       this.pInst,
//   //     );
//   //     this.surfaces.push(s);
//   //     return s;
//   //   }
//   // }

//   // createQuadMap(w: number, h: number, res: number = 20) {
//   //   if (this.pInst && this.buffer) {
//   //     const s = new QuadMap(
//   //       this.surfaces.length,
//   //       w,
//   //       h,
//   //       res,
//   //       this.buffer,
//   //       this.pInst,
//   //     );
//   //     this.surfaces.push(s);
//   //     return s;
//   //   }
//   // }

//   // createTriMap(w: number, h: number, res: number = 20) {
//   //   if (this.pInst && this.buffer) {
//   //     const s = new TriMap(
//   //       this.surfaces.length,
//   //       w,
//   //       h,
//   //       res,
//   //       this.buffer,
//   //       this.pInst,
//   //     );
//   //     this.surfaces.push(s);
//   //     return s;
//   //   }
//   // }

//   createBezierMap(numPoints: number = 5) {
//     if (this.pInst) {
//       const bez = new BezierMap(
//         this.surfaces.length,
//         numPoints,
//         this,
//         this.pInst,
//       );
//       this.surfaces.push(bez);
//       return bez;
//     }
//   }

//   onClick() {
//     if (!this.calibrate) return;

//     if (this.moveMode == 'SURFACES') {
//       this.checkSurfacesClick();
//     } else if (this.moveMode == 'POINTS') {
//       this.checkPointsClick();
//     } else {
//       if (!this.checkPointsClick()) {
//         this.checkSurfacesClick();
//       }
//     }
//   }

//   moveSurfaces() {
//     this.moveMode = 'SURFACES';
//   }

//   moveControlPoints() {
//     this.moveMode = 'POINTS';
//   }

//   moveAll() {
//     this.moveMode = 'ALL';
//   }

//   isMovingPoints() {
//     return this.moveMode == 'ALL' || this.moveMode == 'POINTS';
//   }

//   checkSurfacesClick() {
//     // for (let i = this.lines.length - 1; i >= 0; i--) {
//     //   let s = this.lines[i];
//     //   this.dragged = s.selectSurface();
//     //   if (this.dragged != null) {
//     //     return true;
//     //   }
//     // }

//     for (let i = this.surfaces.length - 1; i >= 0; i--) {
//       let s = this.surfaces[i];
//       this.dragged = s.selectSurface();
//       if (this.dragged != null) {
//         this.selected = s;
//         return true;
//       }
//     }
//     this.selected = null;
//     return false;
//   }

//   checkPointsClick() {
//     // for (let i = this.lines.length - 1; i >= 0; i--) {
//     //   let s = this.lines[i];
//     //   this.dragged = s.selectPoints();
//     //   if (this.dragged != null) {
//     //     return true;
//     //   }
//     // }

//     for (let i = this.surfaces.length - 1; i >= 0; i--) {
//       let s = this.surfaces[i];
//       this.dragged = s.selectPoints();
//       if (this.dragged != null) {
//         this.selected = s;
//         return true;
//       }
//     }
//     this.selected = null;
//     return false;
//   }

//   checkSelectedClick() {
//     if (this.selected) {
//       this.dragged = this.selected.selectPoints();
//       if (this.dragged) return true;
//       return false;
//     }
//     return false;
//   }

//   onDrag() {
//     if (this.dragged != null) this.dragged.moveTo();
//   }

//   onRelease() {
//     this.dragged = null;
//   }

//   isDragging(surface: any) {
//     if (this.dragged === null) return true;
//     return this.dragged === surface;
//   }

//   updateEvents() {
//     if (this.pInst) {
//       if (this.pInst.mouseIsPressed) {
//         if (!this.pMousePressed) {
//           this.onClick();
//         } else {
//           this.onDrag();
//         }
//       } else {
//         if (this.pMousePressed) {
//           this.onRelease();
//         }
//       }
//       this.pMousePressed = this.pInst.mouseIsPressed;
//     }
//   }

//   load(json: string) {
//     try {
//       const state = JSON.parse(json);

//       if (state.surfaces) this.loadSurfaces(state.surfaces);
//       // if (state.lines) this.loadLines(state.lines);
//     } catch (e) {}
//   }

//   loadSurfaces(surfaces: any) {
//     if (surfaces.length !== this.surfaces.length) {
//       console.warn(
//         `json calibration file has ${surfaces.length} surface maps but there are ${this.surfaces.length} surface maps in memory (check sketch.js for # of map objects)`,
//       );
//     }

//     const jTriSurfaces = surfaces.filter((surf: any) => surf.type === 'TRI');
//     const jQuadSurfaces = surfaces.filter((surf: any) => surf.type === 'QUAD');
//     const jBezSurfaces = surfaces.filter((surf: any) => surf.type === 'BEZ');
//     const jPolySurfaces = surfaces.filter((surf: any) => surf.type === 'POLY');

//     const mapTris = this.surfaces.filter((surf: any) => surf.type === 'TRI');
//     const mapQuads = this.surfaces.filter((surf: any) => surf.type === 'QUAD');
//     const mapBez = this.surfaces.filter((surf: any) => surf.type === 'BEZ');
//     const mapPolys = this.surfaces.filter((surf: any) => surf.type === 'POLY');

//     let index = 0;
//     while (index < jTriSurfaces.length && index < mapTris.length) {
//       const s = mapTris[index];
//       if (s.isEqual(mapTris[index])) s.load(jTriSurfaces[index]);
//       else console.warn('mismatch between calibration surface types / ids');
//       index++;
//     }

//     index = 0;
//     while (index < jQuadSurfaces.length && index < mapQuads.length) {
//       const s = mapQuads[index];
//       if (s.isEqual(mapQuads[index])) s.load(jQuadSurfaces[index]);
//       else console.warn('mismatch between calibration surface types / ids');
//       index++;
//     }

//     index = 0;
//     while (index < jBezSurfaces.length && index < mapBez.length) {
//       const s = mapBez[index];
//       if (s.isEqual(mapBez[index])) {
//         s.load(jBezSurfaces[index]);
//       } else
//         console.warn('mismatch between calibration bez surface types / ids');
//       index++;
//     }

//     index = 0;
//     while (index < jPolySurfaces.length && index < mapPolys.length) {
//       const s = mapPolys[index];
//       if (s.isEqual(mapPolys[index])) {
//         s.load(jPolySurfaces[index]);
//       } else
//         console.warn('mismatch between calibration poly surface types / ids');
//       index++;
//     }
//   }

//   // loadLines(lines: any) {
//   //   if (lines.length !== this.lines.length) {
//   //     console.warn(
//   //       `json calibration file has ${lines.length} line maps but there are ${this.lines.length} line maps in memory`,
//   //     );
//   //   }

//   //   let index = 0;
//   //   while (index < lines.length && index < this.lines.length) {
//   //     this.lines[index].load(lines[index]);
//   //     index++;
//   //   }
//   // }

//   toJSON() {
//     let json = { surfaces: [], lines: [] };

//     for (const surface of this.surfaces) {
//       json.surfaces.push(surface.getJson());
//     }

//     // for (const line of this.lines) {
//     //   json.lines.push(line.getJson());
//     // }

//     return json;
//   }

//   startCalibration() {
//     this.calibrate = true;
//   }

//   stopCalibration() {
//     this.calibrate = false;
//   }

//   toggleCalibration() {
//     this.calibrate = !this.calibrate;
//   }

//   beginSurfaces() {
//     console.warn('beginSurfaces() is a deprecated method');
//   }

//   endSurfaces() {
//     console.warn('endSurfaces() is a deprecated method');
//   }

//   renderSurfaces() {
//     console.warn('renderSurfaces() is a deprecated method');
//   }

//   display() {
//     console.warn('display() is a deprecated method');
//   }

//   displayControlPoints() {
//     if (this.calibrate) {
//       for (const surface of this.surfaces) {
//         surface.displayControlPoints();
//       }

//       // for (const lineMap of this.lines) {
//       //   lineMap.displayCalibration();
//       //   lineMap.displayControlPoints();
//       // }
//     }
//   }

//   getOscillator(seconds: number, offset: number = 0) {
//     if (this.pInst) {
//       return getPercentWave(this.pInst, seconds, offset);
//     }
//   }
// }

// export const pMapper = new ProjectionMapper();

// /**
//  * Initializes the projection mapper object
//  *
//  * @param {p5} pInst is the p5 object - useful for instance mode (??)
//  * @param {number} w is the width of the buffer graphics object used to draw textures on mapped surfaces
//  * @param {number} h is the height of the buffer graphics object...
//  */
// export const createProjectionMapper = function (
//   pInst: p5,
//   w?: number,
//   h?: number,
// ): ProjectionMapper {
//   if (!w) w = pInst.width;
//   if (!h) h = pInst.height;
//   pMapper.pInst = pInst;
//   pMapper.init(w, h);
//   return pMapper;
// };

// //@ts-ignore
// p5.prototype.registerMethod('post', () => pMapper.displayControlPoints());
// //@ts-ignore
// p5.prototype.registerMethod('post', () => pMapper.updateEvents());

// export default pMapper;
