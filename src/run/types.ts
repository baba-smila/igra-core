import SketchManager, {
  CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager';
import { DrawingContext } from '@igrajs/core/dContext';
import {
  ProjectionMapping,
  ProjectionMappingDisplay,
  ProjectionMappingOptions,
} from '@igrajs/core/mapping';
import {
  PaneBindings,
  SketchPaneOptions,
  SketchSettingsBase,
  SketchSettingsChange,
} from '@igrajs/common/types';
import { SketchPane } from '@igrajs/core/sketchpane';
import { PluginAPIs, Plugin, PluginAPI } from './plugins';
import { Video } from '@igrajs/common/resources';
import { d } from '@igrajs/common/defaults';
import p5 from 'p5';
import { WebGLRenderer } from 'three';
import { Vector } from '@igrajs/common/class';
// import { VideoResourceOptions } from 'resources/video/types';
// import { AudioResourceOptions } from 'resources/audio/types';

export type Props<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = Omit<CSProps, 'settings'> &
  PluginAPIs<TPlugins> & {
    settings: TSettings;
    dContext: DrawingContext<TP5, TWebGLRenderer>;
    d2: CanvasRenderingContext2D;
    gl: WebGLRenderingContext;
    p: p5;
    three: TWebGLRenderer;
    multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
    mouseDrag?: Vector;
  };

type SketchInit<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TReturn = any,
> = (
  props: Props<TSettings, TPlugins, TP5, TWebGLRenderer> & {
    change: SketchSettingsChange<TSettings>;
    first: boolean;
  },
) => TReturn | Promise<TReturn>;

type SketchPreload<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = (
  props?: Props<TSettings, TPlugins, TP5, TWebGLRenderer>,
) => void | Promise<void>;

export type SketchRender<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TAsync = false,
> = (
  props?: Props<TSettings, TPlugins, TP5, TWebGLRenderer>,
) => TAsync extends true ? Promise<void> : void | Promise<void>;

export type SketchLifeCallback<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = (props?: Props<TSettings, TPlugins, TP5, TWebGLRenderer>) => void;

export type SketchLifeObject<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  preload?: SketchPreload<TSettings, TPlugins, TP5, TWebGLRenderer>; // Preload assets
  init?: SketchInit<TSettings, TPlugins, TP5, TWebGLRenderer>; // Occures at the beginning and with any settings change
  render: SketchRender<TSettings, TPlugins, TP5, TWebGLRenderer>; // Main drawing function
  events?: SketchLifeCallback<TSettings, TPlugins, TP5, TWebGLRenderer>; // Event subscriptions
  resize?: SketchLifeCallback<TSettings, TPlugins, TP5, TWebGLRenderer>; // What happens on resize
  clean?: SketchLifeCallback<TSettings, TPlugins, TP5, TWebGLRenderer>;
  doubleBuffer?: boolean; // If to use double buffering
};

export const SketchLifeObject: SketchLifeObject<any, any> = {
  events: null,
  preload: null,
  init: null,
  render: null,
  resize: null,
  clean: null,
  doubleBuffer: false,
};

export type MainSketchInit<
  TSettings extends SketchSettings,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = SketchInit<
  TSettings,
  TPlugins,
  TP5,
  TWebGLRenderer,
  | SketchLifeObject<TSettings, TPlugins, TP5, TWebGLRenderer>
  | SketchRender<TSettings, TPlugins, TP5, TWebGLRenderer>
>;

export type SketchLife<
  TSettings extends SketchSettings,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> =
  // Full sketch life object
  | SketchLifeObject<TSettings, TPlugins, TP5, TWebGLRenderer>
  // Or the init function - which will return the rest of the life object (or just the render function)
  | MainSketchInit<TSettings, TPlugins, TP5, TWebGLRenderer>;

// export type ResourcesSettings = {
//   video?: VideoResourceOptions | VideoResourceOptions[];
//   audio?: AudioResourceOptions | AudioResourceOptions[];
// };

export type SketchResources = {
  video?: Video[];
  audio?: MediaStream[];
};

export type CSProps<TP5 extends object = any> = Omit<
  CanvasSketchProps<CanvasSketchSettings>,
  'p5'
> & {
  p5: p5;
};

type ThreeConstructor<TWebGLRenderer extends WebGLRenderer> = new (parameters: {
  context?: WebGLRenderingContext;
}) => TWebGLRenderer;

export type IgraOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  plugins?: TPlugins;
  bindings?: PaneBindings<TSettings>;
  pane?: SketchPaneOptions<TSettings>;
  p5?: TP5;
  three?: ThreeConstructor<TWebGLRenderer>;
};

export const IgraOptions: IgraOptions<any, any> = {
  plugins: {},
  bindings: {},
  pane: {},
};

export type IgraContext<
  TSettings extends SketchSettings = any,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  dContext?: DrawingContext<TP5, TWebGLRenderer>;
  sketchManager?: SketchManager<CanvasSketchSettings>;
  props?: Props<TSettings, TPlugins, TP5, TWebGLRenderer>;
  pane?: SketchPane<TSettings>;
  pMapping?: ProjectionMapping;
  settings?: TSettings;
  resources?: SketchResources;
  plugin?: {
    instances?: Record<string, Plugin>;
    apis?: Record<string, PluginAPI>;
  };
};

export type SketchSettings = SketchSettingsBase & {
  canvas?: SketchCanvasSettings;
  resources?: SketchResources;
  pMapping?: ProjectionMappingOptions;
};

export type SketchCanvasSettings = {
  dimensions?: {
    units?: 'px' | 'in' | 'cm' | 'mm';
    orientation?: 'landscape' | 'portrait';
    width?: number;
    height?: number;
    pixelsPerInch?: number;
    pixelRatio?: number;
    scaleContext?: boolean;
    scaleToView?: boolean;
    scaleToFit?: boolean;
    styleCanvas?: boolean;
    bleed?: number;
  };
  animation?: {
    animate?: boolean;
    fps?: number;
    playing?: boolean;
    loop?: boolean;
    duration?: number;
    totalFrames?: number;
    playbackRate?: 'throttle' | 'fixed' | 'synchronized';
    timeScale?: number;
    frame?: number;
    time?: number;
  };
  export?: {
    file?: string;
    suffix?: string;
    prefix?: string;
    encoding?: string;
    encodingQuality?: number;
  };
  render?: {
    context?: '2d' | 'webgl';
    flush?: boolean;
  };
};

export const SketchCanvasSettings: SketchCanvasSettings = {
  // Dimensions related
  dimensions: {
    units: 'px',
    orientation: 'landscape',
    width: 0,
    height: 0,
    pixelsPerInch: 72,
    bleed: 0,
    pixelRatio: window.devicePixelRatio,
    scaleContext: true,
    scaleToView: false,
    scaleToFit: true,
    styleCanvas: true,
  },
  // Animation related
  animation: {
    animate: true,
    fps: 30,
    playing: true,
    loop: true,
    duration: 0,
    totalFrames: 0,
    playbackRate: 'fixed',
    timeScale: 1,
    frame: 0,
    time: 0,
  },
  // Render related
  render: {
    context: '2d',
    flush: true,
  },
  // Export related
  export: {
    file: '',
    suffix: '',
    prefix: '',
    encoding: 'image/png',
    encodingQuality: 0.95,
  },
};

export const SketchSettings: SketchSettings = {
  name: null,
  nickname: '',
  pMapping: d(ProjectionMappingOptions),
  canvas: d(SketchCanvasSettings),
};
