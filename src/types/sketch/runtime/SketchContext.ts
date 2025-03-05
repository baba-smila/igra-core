import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginsFromCtors,
} from '@core/internal/plugins/index.js';
import { WebGLRenderer } from 'three';
import { SketchProps } from '@core/types/sketch/runtime/SketchProps.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { SessionStore } from '@core/main/SessionStore.js';
import {
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourcesFromCtors,
} from '@core/resources/types/index.js';
import { DrawingContext } from '@core/types/index.js';

export class SketchContext<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
> {
  constructor(public settings: TSettings) {
    this.session = new SessionStore<TSettings>(this.settings.name);
  }

  drawing: DrawingContext<TP5, TWebGLRenderer>;
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>,
    TP5,
    TWebGLRenderer
  > = {} as any;
  session: SessionStore<TSettings>;

  plugins: {
    instances: Record<string, Plugin>;
    apis: Record<string, PluginAPI>;
  } = {
    instances: {},
    apis: {},
  };

  resources: {
    factories: Record<string, Resource>;
    instances: Record<string, ResourceInstance>;
  } = {
    factories: {},
    instances: {},
  };

  getResourceInstance<T extends ResourceInstance>(
    type: string,
    name: string,
  ): T {
    const { instances } = this.resources;
    const entries = Object.entries(instances);
    const filterByType = entries.filter(
      ([_, instance]) => instance.type === type,
    );

    if (!filterByType.length) return null;

    if (!name || !instances[name]) return filterByType[0][1] as T;

    return instances[name] as T;
  }

  getResourceNames(type: string) {
    const { factories } = this.resources;
    const entries = Object.entries(factories);
    const filterByType = entries.filter(
      ([_, instance]) => instance.type === type,
    );

    return filterByType.map(([name]) => name);
  }
}
