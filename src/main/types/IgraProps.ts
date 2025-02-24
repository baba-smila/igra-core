import {
  CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

import { ProjectionMappingDisplay } from '@core/main/pMapping/types.js';
import { IgraPluginAPIs } from '../../plugins/index.js';
import p5 from 'p5';
import { WebGLRenderer } from 'three';
import { Vector } from '@core/types/classes/index.js';
import { SketchSettings } from '@core/types/entities/SketchSettings.js';
import { DrawingContext } from '../../types/DrawingContext.js';

export type CSProps<TP5 extends object = any> = Omit<
  CanvasSketchProps<CanvasSketchSettings>,
  'p5'
> & {
  p5: p5;
};

export type IgraProps<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = Omit<CSProps, 'settings' | 'context'> &
  IgraPluginAPIs<TPlugins> & {
    settings: TSettings;
    context: DrawingContext<TP5, TWebGLRenderer>;
    d2: CanvasRenderingContext2D;
    gl: WebGLRenderingContext;
    p: p5;
    three: TWebGLRenderer;
    multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
    mouseDrag?: Vector;
  };
