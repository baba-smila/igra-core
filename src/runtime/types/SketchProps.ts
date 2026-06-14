import {
  CanvasSketchProps as _CanvasSketchProps,
  CanvasSketchSettings,
} from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';

// import { ProjectionMappingDisplay } from "@igrajs/core/projection/types.js";
import { PluginAPIs, Plugins } from '@igrajs/core/internal/types/plugins/index.js';
import { SketchSettings } from '@igrajs/core/types/sketch/SketchSettings.js';

import {
  InferResourceInstance,
  InferResourceOptions,
  Resource,
  ResourceInstances,
  Resources,
} from '@igrajs/core/resources/types/index.js';
import { Path } from '@igrajs/core/types/utils.js';
import { HtmlDocumentEvent, KeyboardKeys } from '@igrajs/core/dom.js';
// import { AttachLibFunction } from './SketchLibs.js';
import { Vector } from '@igrajs/core/math/Vector.js';
import { Ctor } from '@igrajs/core/types/Ctor.js';
import { SketchContext } from '../class/SketchContext.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import * as Three from 'three';
// import * as Pixi from "pixi.js";
import * as Tone from 'tone';
import { P5 } from './SketchLibs.js';

export type CanvasSketchProps = Omit<_CanvasSketchProps<CanvasSketchSettings>, 'p5'> & {
  p5?: P5;
};

export type SketchProps<
  TSettings extends SketchSettings<TPlugins, TResources> = any,
  TPlugins extends Plugins = any,
  TResources extends Resources = any,
> = Omit<CanvasSketchProps, 'settings' | 'context' | 'update'> & // canvas-sketch props without settings and context which are overwritten
  // Inferred plugin APIs
  PluginAPIs<TPlugins> &
  // Drawing context - broken up as well
  RenderContext & {
    // Sketch settings
    settings: TSettings;
    // Sketch context
    sketchContext: SketchContext;
    // Drawing context
    context: RenderContext;
    // Resources
    resources: ResourceInstances<TResources>;
    // Projection mapping related
    // multiMapping?: (...displays: ProjectionMappingDisplay[]) => void;
    // Tone
    tone: Tone.Context;
    // Misc
    center: Vector; // Center of the canvas
    ratio: number; // Ratio of the canvas (width / height)
    area: number; // Size of the canvas (width * height)
    // let watch
    watch: WatchVarDelegate;
  };

type WatchVarDelegate = {
  (name: string, variable: any): void;
  (vars: Record<string, any>): void;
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
  attach: {
    three: (library?: any) => Promise<Three.WebGLRenderer>;
    // pixi: (library?: any) => Promise<Pixi.Renderer>;
    tone: (library?: any) => Promise<Tone.Context>;
  };
  create: <TResource extends Resource>(
    type: Ctor<TResource>,
    options: InferResourceOptions<TResource>,
  ) => Promise<InferResourceInstance<TResource>>;
};
