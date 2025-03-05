import {
  CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

import { ProjectionMappingDisplay } from '@core/main/projection/types.js';
import { PluginAPIs, Plugins } from '@core/internal/plugins/index.js';
import p5 from 'p5';
import { WebGLRenderer } from 'three';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { DrawingContext } from '@core/types/DrawingContext.js';
import { ResourceInstances, Resources } from '@core/resources/types/index.js';

export type CSProps<TP5 extends object = any> = Omit<
  CanvasSketchProps<CanvasSketchSettings>,
  'p5'
> & {
  p5: p5;
};

export type SketchProps<
  TSettings extends SketchSettings<TPlugins, TResources> = any,
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = Omit<CSProps, 'settings' | 'context'> &
  PluginAPIs<TPlugins> & {
    // Sketch settings
    settings: TSettings;
    // Resources
    resources: ResourceInstances<TResources>;
    // Drawing context
    context: DrawingContext<TP5, TWebGLRenderer>;
    // Drawing context, broken up
    d2: CanvasRenderingContext2D;
    gl: WebGLRenderingContext;
    p: p5;
    three: TWebGLRenderer;
    // Projection mapping related
    multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
    // mouseDrag?: Vector;
  };
