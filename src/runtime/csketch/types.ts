import { P5 } from '../types/index.js';

//#region Units
export type UnitType = 'mm' | 'cm' | 'm' | 'pc' | 'pt' | 'in' | 'ft' | 'px';
export const unitTypes: UnitType[] = ['mm', 'cm', 'm', 'pc', 'pt', 'in', 'ft', 'px'];
export type UnitSystem = 'metric' | 'imperial';
//#endregion

//#region Paper Sizes
export type PaperSize = {
  dimensions: [number, number];
  units: UnitType;
};
export type PaperSizes = Record<string, PaperSize>;
//#endregion

//#region Canvas Context
export type CanvasContext =
  | CanvasRenderingContext2D
  | WebGLRenderingContext
  | WebGL2RenderingContext;

export type CanvasContextKind = '2d' | 'webgl' | 'webgpu';

export type PixelatedContext = CanvasRenderingContext2D & {
  mozImageSmoothingEnabled?: boolean;
  oImageSmoothingEnabled?: boolean;
  webkitImageSmoothingEnabled?: boolean;
  msImageSmoothingEnabled?: boolean;
};
//#endregion

//#region Create Canvas
type BaseCreateCanvasSettings = {
  attributes?: CanvasRenderingContext2DSettings & WebGLContextAttributes;
  pixelated?: boolean;
};

export type CreateCanvasSettings = BaseCreateCanvasSettings & {
  context?: CanvasContextKind;
};
//#endregion

//#region Size And Resize
export interface CanvasSizeProps {
  bleed: number;
  pixelRatio: number;
  width: number;
  height: number;
  dimensions: [number, number];
  units: UnitType;
  scaleX: number;
  scaleY: number;
  pixelsPerInch: number;
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  trimWidth: number;
  trimHeight: number;
  styleWidth: number;
  styleHeight: number;
}

export interface CanvasResizeSettings {
  bleed?: number;
  dimensions?: string | [number, number];
  exportPixelRatio?: number;
  maxPixelRatio?: number;
  orientation?: 'landscape';
  parent?: Node | false;
  pixelRatio?: number;
  pixelsPerInch?: number;
  scaleToFit?: boolean;
  scaleToFitPadding?: number;
  scaleToView?: boolean;
  units?: UnitType;
}

export type ResizeProps = { exporting?: boolean };

export type CanvasResizeSettingsWithDimensions = CanvasResizeSettings & {
  dimensions: string | [number, number];
};
//#endregion

//#region P5.js Types
export type P5Constructor = new (sketch: (p5: P5) => void) => P5;

export interface P5ConstructorWithPreload {
  p5: P5Constructor;
  preload?: (p5: P5) => void;
}
//#endregion

//#region Settings
type BaseSettings = {
  animate?: boolean;
  svg?: boolean;
  duration?: number;
  encoding?: string;
  encodingQuality?: number;
  file?: string | ((opt: ResolveFilenameOpt) => string);
  flush?: boolean;
  fps?: number;
  frame?: number;
  hotkeys?: boolean;
  id?: string;
  loop?: boolean;
  name?: string;
  p5?: boolean | P5 | P5Constructor | P5ConstructorWithPreload;
  playbackRate?: 'fixed' | 'throttle';
  playing?: boolean;
  prefix?: string;
  resizeCanvas?: boolean;
  scaleContext?: boolean;
  scaleToView?: boolean;
  styleCanvas?: boolean;
  suffix?: string;
  time?: number;
  timeScale?: number;
  totalFrames?: number;
} & CanvasResizeSettings;

export type CanvasSketchSettings = CreateCanvasSettings & BaseSettings;
//#endregion

//#region Props
export type CanvasSketchProps = TimeProps &
  CanvasSizeProps & {
    canvas: HTMLCanvasElement;
    context: CanvasContext;
    gl?: WebGLRenderingContext;
    deltaTime: number;
    started: boolean;
    exporting: boolean;
    playing: boolean;
    recording: boolean;
    settings: CanvasSketchSettings;
    p5?: P5;
    render: () => RenderResult;
    togglePlay: () => void;
    dispatch: (cb: CanvasSketchCallback) => void;
    tick: () => void;
    resize: () => boolean;
    update: (opt?: CanvasSketchSettings) => CanvasSketchProps;
    play: () => void;
    pause: () => void;
    stop: () => void;
  };

//#endregion

//#region Sketch
export type Sketch =
  | ((props: CanvasSketchProps) => RenderResult)
  | {
      begin?: (props: CanvasSketchProps) => void;
      end?: (props: CanvasSketchProps) => void;
      render?: (props: CanvasSketchProps) => RenderResult;
      resize?: (props: CanvasSketchProps) => void;
      tick?: (props: CanvasSketchProps) => void;
      unload?: (props: CanvasSketchProps) => void;
    };

export type CreateSketch = (props: CanvasSketchProps) => Sketch | Promise<Sketch | void> | void;
export type CanvasSketchCallback = (props: CanvasSketchProps) => void;

export type SketchObject = Exclude<Sketch, Function>;
//#endregion

//#region Time Props
export interface GetTimePropsSettings {
  duration?: number;
  totalFrames?: number;
  timeScale?: number;
  fps?: number;
  dimensions?: string | [number, number];
  units?: UnitType;
  time?: number;
  frame?: number;
}

export interface TimeProps {
  playhead: number;
  time: number;
  frame: number;
  duration: number;
  totalFrames: number;
  fps: number;
  timeScale: number;
}
//#endregion

//#region Size Props
export type SizeProps = Pick<
  CanvasSizeProps,
  | 'width'
  | 'height'
  | 'pixelRatio'
  | 'canvasWidth'
  | 'canvasHeight'
  | 'viewportWidth'
  | 'viewportHeight'
>;
//#endregion

//#region Export And Save
export interface ExportFrameOpt {
  commit?: boolean;
  sequence?: boolean;
  save?: boolean;
  timeStamp?: string;
}

export interface ExportOptions {
  sequence?: boolean;
  save?: boolean;
  fps: number;
  frame?: number;
  file?: string | ((opt: ResolveFilenameOpt) => string);
  name?: string;
  prefix?: string;
  suffix?: string;
  encoding?: string;
  encodingQuality?: number;
  timeStamp: string;
  totalFrames: number;
}

export interface DoExportFrameOpts extends Partial<ExportOptions> {
  hash?: string;
}

export type FrameExport = {
  sequence?: boolean;
  fps?: number;
  frame?: number;
  file?: string | ((opt: ResolveFilenameOpt) => string);
  name?: string;
  prefix: string;
  suffix: string;
  timeStamp?: string;
  totalFrames?: number;
  extension: string;
  data?: HTMLCanvasElement | object;
  dataURL?: string;
  type?: string;
  layer: number;
  totalLayers: number;
} & SaveResult;

export type RenderResult = Array<
  { data?: HTMLCanvasElement | object; dataURL?: string } | HTMLCanvasElement | undefined
> | void;

export type SaveResult =
  | {
      filename: string;
      client: false;
    }
  | { save: false }
  | ({
      save: true;
      filename: string;
      client: boolean;
    } & (
      | object
      | {
          stream: boolean;
          outputName: string;
        }
    ));

export interface SaveOpt {
  sequence?: boolean;
  save: boolean;
  fps?: number;
  frame?: number;
  file?: string | ((opt: ResolveFilenameOpt) => string);
  filename?: string;
  name?: string;
  prefix: string;
  suffix: string;
  timeStamp?: string;
  totalFrames?: number;
  extension: string;
  data?: HTMLCanvasElement | object;
  dataURL?: string;
  type?: string;
  layer: number;
  totalLayers: number;
}

export interface ExportCanvasOpt {
  encoding?: string;
  encodingQuality?: number;
}

export interface ResolveFilenameOpt {
  file?: string | ((opt: ResolveFilenameOpt) => string);
  extension?: string;
  frame?: number;
  totalFrames?: number;
  totalLayers?: number;
  layer?: number;
  timeStamp?: string;
  prefix?: string;
  name?: string;
  hash?: string;
  suffix?: string;
}
//#endregion

//#region Window
export type CanvasSketchWindow = Window &
  typeof globalThis & {
    createCanvas?: unknown;
  };
//#endregion
