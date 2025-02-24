import { WebGLRenderer } from 'three';
import { IgraProps } from './IgraProps.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '../../types/entities/SketchSettings.js';

type SketchInit<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TReturn = any,
> = (
  props: IgraProps<TSettings, TPlugins, TP5, TWebGLRenderer> & {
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
  props?: IgraProps<TSettings, TPlugins, TP5, TWebGLRenderer>,
) => void | Promise<void>;

export type SketchRender<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
  TAsync = false,
> = (
  props?: IgraProps<TSettings, TPlugins, TP5, TWebGLRenderer>,
) => TAsync extends true ? Promise<void> : void | Promise<void>;

export type SketchLifeCallback<
  TSettings extends SketchSettings,
  TPlugins extends object,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = (props?: IgraProps<TSettings, TPlugins, TP5, TWebGLRenderer>) => void;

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
