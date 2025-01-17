import {
  CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

import { ProjectionMappingDisplay } from '@igrajs/core/pMapping/types.js';
import { PluginAPIs } from './plugins.js';
import p5 from 'p5';
import { WebGLRenderer } from 'three';
import { Vector } from '@igrajs/base/class/index.js';
import { SketchSettings } from './SketchSettings.js';
import { DrawingContext } from './DrawingContext.js';

export type CSProps<TP5 extends object = any> = Omit<
  CanvasSketchProps<CanvasSketchSettings>,
  'p5'
> & {
  p5: p5;
};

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
