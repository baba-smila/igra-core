// import { createProjectionMapper, ProjectionMapper } from './mapper/index.js';
// import { Disposable } from '@igrajs/core/types/index.js';
// import { onKeyUp } from '@igrajs/core/dom.js';
// import { random } from 'lodash';
// import {
//   ProjectionOptions as ProjectionOptions,
//   ProjectionMappingDisplay,
// } from './types.js';
// import { defaults } from '@igrajs/core/defaults.js';
// import { multipleForEach } from '@igrajs/core/extensions/index.js';
// import $ from 'jquery';
// import { Subject } from 'rxjs';
// import { RenderContext } from '@igrajs/core/runtime/types/RenderContext.js';

// // PROJECT: ProjectionMapping
// // LOW: Implement masked projection mapping

// export class Projection implements Disposable {
//   constructor(options: ProjectionOptions) {
//     this.options = defaults(options, ProjectionOptions);
//   }

//   async dispose() {
//     $(document).off(`.mapping-${this.id}`);
//   }

//   id: number;
//   context: RenderContext;
//   options: ProjectionOptions;
//   mapper: ProjectionMapper;
//   onChanged: Subject<void> = new Subject();

//   private _initialized = false;
//   init(context: RenderContext) {
//     if (this._initialized) return;
//     this._initialized = true;

//     this.context = context;
//     this.mapper = createProjectionMapper(context.p);
//     this.mapper.calibrate = this.options.editMode;
//     if (this.options.state) this.mapper.load(this.options.state);
//     this.id = random(100000, 999999);
//     this.events();
//   }

//   events() {
//     onKeyUp('m', () => this.toggleCalibration());
//     $(document).on(`mouseup.mapping-${this.id}`, (e) => {
//       if (!this.options.editMode) return;

//       let activeSurface: any = this.getActiveSurface();

//       if (e.ctrlKey) {
//         if (e.altKey) activeSurface && this.removeSurface(activeSurface);
//         else if (e.shiftKey) this.createBezierMap(e.clientX, e.clientY);
//         else activeSurface?.removeSegment && activeSurface.removeSegment();

//         this.save();
//       } else if (e.shiftKey) {
//         activeSurface?.addSegment && activeSurface.addSegment();

//         this.save();
//       }
//     });
//   }

//   private removeSurface(surface: any) {
//     this.mapper.surfaces.splice(this.mapper.surfaces.indexOf(surface), 1);
//     this.save();
//   }

//   private getActiveSurface() {
//     for (let surface of this.mapper.surfaces) {
//       if (surface.isMouseOver && surface.isMouseOver()) return surface;
//     }
//   }

//   save() {
//     this.options.state = this.mapper.toJSON();

//     this.onChanged.next();
//   }

//   render(context: RenderContext, ...displays: ProjectionMappingDisplay[]) {
//     if (!this.options.enable) {
//       displays.forEach((display) => display(context));
//       return;
//     }

//     if (displays.length === 0) throw new Error('No displays provided');

//     multipleForEach(
//       this.mapper.surfaces as any[],
//       displays,
//       ([surface, display]) => {
//         display &&
//           surface.displaySketch((pg) => display({ ...context, p: pg }));
//         //   surface.displaySketch(
//         //     () => display.sketch(this.context),
//         //     display.tX,
//         //     display.tY,
//         //     display.texW,
//         //     display.texH,
//         //   );
//       },
//     );
//   }

//   // createQuadMap(
//   //   w: number,
//   //   h: number,
//   //   x?: number,
//   //   y?: number,
//   //   res: number = 20,
//   // ) {
//   //   let surface = this.mapper.createQuadMap(w, h, res);

//   //   this.setSurfaceLocation(surface, x, y);
//   //   this.save();
//   // }

//   // createTriMap(w: number, h: number, x?: number, y?: number, res: number = 20) {
//   //   let surface = this.mapper.createTriMap(w, h, res);

//   //   this.setSurfaceLocation(surface, x, y);
//   //   this.save();
//   // }

//   // createPolyMap(x?: number, y?: number, numPoints: number = 3) {
//   //   let surface = this.mapper.createPolyMap(numPoints);

//   //   this.setSurfaceLocation(surface, x, y);
//   //   this.save();
//   // }

//   createBezierMap(x?: number, y?: number, numPoints: number = 5) {
//     let surface = this.mapper.createBezierMap(numPoints);

//     this.setSurfaceLocation(surface, x, y);
//     this.save();
//   }

//   private setSurfaceLocation(surface: any, x: number, y: number) {
//     surface.x = x ?? this.context.p.width / 2;
//     surface.y = y ?? this.context.p.height / 2;
//     this.save();
//   }

//   toggleCalibration() {
//     this.mapper.toggleCalibration();
//     this.options.editMode = this.mapper.calibrate;
//   }

//   refresh() {
//     this.editMode = this.options.editMode;
//   }

//   set editMode(value: boolean) {
//     this.mapper.calibrate = value;
//     this.options.editMode = value;
//   }

//   get editMode() {
//     return this.mapper.calibrate;
//   }

//   get anySurfaces() {
//     return this.mapper.surfaces.length > 0;
//   }
// }
