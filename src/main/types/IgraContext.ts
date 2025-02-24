import { DrawingContext } from '@core/index.js';
import { IgraPlugin, IgraPluginAPI } from '../../plugins/index.js';
import { WebGLRenderer } from 'three';
import { IgraProps } from '@core/main/types/IgraProps.js';
import { SketchSettings } from '@core/types/entities/SketchSettings.js';
import { SessionStore } from '@core/main/SessionStore.js';

export type IgraContext<
  TSettings extends SketchSettings = any,
  TPlugins extends object = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> = {
  dContext?: DrawingContext<TP5, TWebGLRenderer>;
  props?: IgraProps<TSettings, TPlugins, TP5, TWebGLRenderer>;
  session?: SessionStore<TSettings>;
  settings?: TSettings;
  plugin?: {
    instances?: Record<string, IgraPlugin>;
    apis?: Record<string, IgraPluginAPI>;
  };
};
