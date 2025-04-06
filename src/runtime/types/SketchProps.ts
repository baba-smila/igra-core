import {
  CanvasSketchProps as _CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

import { ProjectionMappingDisplay } from '@core/runtime/projection/types.js';
import { PluginAPIs, Plugins } from '@core/internal/types/plugins/index.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import {
  RenderContext,
  IRenderContext,
} from '@core/runtime/types/RenderContext.js';
import {
  InferResourceInstance,
  InferResourceOptions,
  Resource,
  ResourceInstances,
  Resources,
} from '@core/resources/types/index.js';
import { Path } from '@core/types/utils.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@core/dom.js';
import * as Tone from 'tone';
import { AttachLibFunction } from './SketchLibs.js';
import { Vector } from '@core/art/vector.js';
import { Ctor } from '@core/types/Ctor.js';
import { SketchContext } from '../class/SketchContext.js';

export type CanvasSketchProps = _CanvasSketchProps<CanvasSketchSettings>;

export type SketchProps<
  TSettings extends SketchSettings<TPlugins, TResources> = any,
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = Omit<CanvasSketchProps, 'settings' | 'context' | 'update'> & // canvas-sketch props without settings and context which are overwritten
  // Inferred plugin APIs
  PluginAPIs<TPlugins> &
  // Drawing context - broken up as well
  IRenderContext & {
    // Sketch settings
    settings: TSettings;
    // Sketch context
    sketchContext: SketchContext;
    // Drawing context
    context: RenderContext;
    // Resources
    resources: ResourceInstances<TResources>;
    // Projection mapping related
    multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
    // Tone
    tone: Tone.Context;
    // Misc
    center: Vector; // Center of the canvas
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
  attach: AttachLibFunction;
  create: <TResource extends Resource>(
    type: Ctor<TResource>,
    options: InferResourceOptions<TResource>,
  ) => Promise<InferResourceInstance<TResource>>;
};
