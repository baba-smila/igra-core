import { createProjectionMapper, ProjectionMapper } from './mapper/index.js';
import { IDisposable } from '@igrajs/base/interfaces/index.js';
import { onKeyUp } from '@igrajs/core/dom.js';
import { random } from 'lodash';
import { ProjectionMappingOptions, ProjectionMappingDisplay } from './types.js';
import { defaults } from '@igrajs/base/defaults.js';
import { multipleForEach } from '@igrajs/base/extensions/index.js';
import $ from 'jquery';
import { Subject } from 'rxjs';
import { DrawingContext } from '@igrajs/core/types/DrawingContext.js';

// TODO: Finish implementing ProjectionMapping
// TODO: Implement masked projection mapping

export class ProjectionMapping implements IDisposable {
  constructor(options: ProjectionMappingOptions) {
    this.options = defaults(options, ProjectionMappingOptions);
  }

  async dispose() {
    $(document).off(`.mapping-${this.id}`);
  }

  id: number;
  dContext: DrawingContext;
  options: ProjectionMappingOptions;
  mapper: ProjectionMapper;
  onChanged: Subject<void> = new Subject();

  private _initialized = false;
  init(dContext: DrawingContext) {
    if (this._initialized) return;
    this._initialized = true;

    this.dContext = dContext;
    this.mapper = createProjectionMapper(dContext.p);
    this.mapper.calibrate = this.options.editMode;
    if (this.options.state) this.mapper.load(this.options.state);
    this.id = random(100000, 999999);
    this.events();
  }

  events() {
    onKeyUp('m', () => this.toggleCalibration());
    $(document).on(`mouseup.mapping-${this.id}`, (e) => {
      if (!this.options.editMode) return;

      let activeSurface: any = this.getActiveSurface();

      if (e.ctrlKey) {
        if (e.altKey) activeSurface && this.removeSurface(activeSurface);
        else if (e.shiftKey) this.createBezierMap(e.clientX, e.clientY);
        else activeSurface?.removeSegment && activeSurface.removeSegment();

        this.save();
      } else if (e.shiftKey) {
        activeSurface?.addSegment && activeSurface.addSegment();

        this.save();
      }
    });
  }

  private removeSurface(surface: any) {
    this.mapper.surfaces.splice(this.mapper.surfaces.indexOf(surface), 1);
    this.save();
  }

  private getActiveSurface() {
    for (let surface of this.mapper.surfaces) {
      if (surface.isMouseOver && surface.isMouseOver()) return surface;
    }
  }

  save() {
    this.options.state = this.mapper.toJSON();

    this.onChanged.next();
  }

  render(dContext: DrawingContext, ...displays: ProjectionMappingDisplay[]) {
    if (!this.options.enable) {
      displays.forEach((display) => display(dContext));
      return;
    }

    if (displays.length === 0) throw new Error('No displays provided');

    multipleForEach(
      this.mapper.surfaces as any[],
      displays,
      ([surface, display]) => {
        display &&
          surface.displaySketch((pg) => display({ ...dContext, p: pg }));
        //   surface.displaySketch(
        //     () => display.sketch(this.dContext),
        //     display.tX,
        //     display.tY,
        //     display.texW,
        //     display.texH,
        //   );
      },
    );
  }

  // createQuadMap(
  //   w: number,
  //   h: number,
  //   x?: number,
  //   y?: number,
  //   res: number = 20,
  // ) {
  //   let surface = this.mapper.createQuadMap(w, h, res);

  //   this.setSurfaceLocation(surface, x, y);
  //   this.save();
  // }

  // createTriMap(w: number, h: number, x?: number, y?: number, res: number = 20) {
  //   let surface = this.mapper.createTriMap(w, h, res);

  //   this.setSurfaceLocation(surface, x, y);
  //   this.save();
  // }

  // createPolyMap(x?: number, y?: number, numPoints: number = 3) {
  //   let surface = this.mapper.createPolyMap(numPoints);

  //   this.setSurfaceLocation(surface, x, y);
  //   this.save();
  // }

  createBezierMap(x?: number, y?: number, numPoints: number = 5) {
    let surface = this.mapper.createBezierMap(numPoints);

    this.setSurfaceLocation(surface, x, y);
    this.save();
  }

  private setSurfaceLocation(surface: any, x: number, y: number) {
    surface.x = x ?? this.dContext.p.width / 2;
    surface.y = y ?? this.dContext.p.height / 2;
    this.save();
  }

  toggleCalibration() {
    this.mapper.toggleCalibration();
    this.options.editMode = this.mapper.calibrate;
  }

  refresh() {
    this.editMode = this.options.editMode;
  }

  set editMode(value: boolean) {
    this.mapper.calibrate = value;
    this.options.editMode = value;
  }

  get editMode() {
    return this.mapper.calibrate;
  }

  get anySurfaces() {
    return this.mapper.surfaces.length > 0;
  }
}
