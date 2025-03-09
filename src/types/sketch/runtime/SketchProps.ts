import {
  CanvasSketchProps as _CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

import { ProjectionMappingDisplay } from '@core/runtime/projection/types.js';
import { PluginAPIs, Plugins } from '@core/internal/plugins/index.js';
import p5 from 'p5';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { DrawingContext } from '@core/types/DrawingContext.js';
import { ResourceInstances, Resources } from '@core/resources/types/index.js';
import { Path } from '@core/types/utils.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import { ThreeConstructor } from './SketchLibs.js';
import { WebGLRenderer } from 'three';

export type CanvasSketchProps = _CanvasSketchProps<CanvasSketchSettings>;

export type SketchProps<
  TSettings extends SketchSettings<TPlugins, TResources> = any,
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = Omit<CanvasSketchProps, 'settings' | 'context'> & // canvas-sketch props without settings and context which are overwritten
  // Inferred plugin APIs
  PluginAPIs<TPlugins> &
  // Drawing context - broken up as well
  DrawingContext & {
    // Sketch settings
    settings: TSettings;
    // Drawing context
    context: DrawingContext;
    // Resources
    resources: ResourceInstances<TResources>;
    // Projection mapping related
    multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
  };

export type SketchInitProps<
  TSettings extends SketchSettings<TPlugins, TResources> = any,
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = SketchProps<TSettings, TPlugins, TResources> & {
  first: boolean;
  // Event subscription
  on: (event: HtmlDocumentEvent, callback: (event: any) => void) => void;
  onKey: (key: KeyboardKeys, callback: (event: KeyboardEvent) => void) => void;
  // Preload resources
  preload: (...urls: string[]) => Promise<void>;
  // Call an update on the sketch settings
  update: (path?: Path<TSettings>) => void;
  // Three.js renderer
  attachThree: <TGLRenderer extends WebGLRenderer>(
    ctor: ThreeConstructor<TGLRenderer>,
  ) => TGLRenderer;
};
