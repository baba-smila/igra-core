import {
  Plugin,
  PluginAPI,
  PluginCtors,
  PluginOptions,
  PluginsFromCtors,
} from '@core/internal/plugins/index.js';
import {
  CanvasSketchProps,
  SketchProps,
} from '@core/types/sketch/runtime/SketchProps.js';
import {
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/SketchSettings.js';
import { SketchStore } from './SketchStore.js';
import {
  Resource,
  ResourceCtors,
  ResourceInstance,
  ResourceOptions,
  ResourcesFromCtors,
} from '@core/resources/types/index.js';
import {
  Ctor,
  DrawingContext,
  Sketch,
  SketchPaneBindings,
  SketchPaneOptions,
} from '@core/types/index.js';
import { SketchOptions } from '@core/types/sketch/runtime/SketchOptions.js';
import { defaults } from '@core/defaults.js';
import { mapObject } from '@core/object.js';
import { tryThenOnBodyClick } from '@core/dom.js';
import { arrayOrObject, defaultTrue } from '@core/misc.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import p5 from 'p5';
import { mergeToOrigin } from '@core/merge.js';
import { IgraDefaults } from '../defaults.js';
import _ from 'lodash';

export class SketchContext<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
> {
  constructor(
    public settings: TSettings,
    public options: SketchOptions<TSettings, TPlugins, TResources>,
  ) {
    this.store = new SketchStore<TSettings>(this.settings.name);
  }

  //#region Fields
  dContext: DrawingContext;
  props: SketchProps<
    TSettings,
    PluginsFromCtors<TPlugins>,
    ResourcesFromCtors<TResources>
  > = {} as any;
  store: SketchStore<TSettings>;
  //#endregion

  //#region Validate store
  // If the user provides the same settings object in code, we should keep the session settings
  // As to preserve the changes made by the user in the session
  // If the user provides a new settings object in code, we should start afresh
  validateStore() {
    // Original settings - the settings provided by the user in their code
    const originalSettings = this.store.originalSettings;
    // Check if there are any stored original settings and if they are loyal to the provided settings
    const loyal =
      !!originalSettings && _.isEqual(this.settings, originalSettings);

    if (loyal) {
      // If the settings are loyal, we should merge the session settings with the provided settings
      mergeToOrigin(this.settings, this.store.settings);
      // And store the merged settings
      this.store.settings = this.settings;
    } else {
      // If the settings are not loyal, we should store the provided settings as the original settings
      this.store.originalSettings = this.settings;
      // And store the provided settings as the session settings
      this.store.settings = this.settings;
    }
  }
  //#endregion

  //#region Drawing context
  createDrawingContext(csProps: CanvasSketchProps) {
    const { context } = this.settings.canvas.render;
    const dContext = {
      p: csProps.p5,
      d2: context != 'webgl' ? (csProps.context as any) : undefined,
      gl: context == 'webgl' ? (csProps.context as any) : undefined,
    } as DrawingContext;

    this.dContext = dContext;

    return dContext;
  }
  //#endregion

  //#region Canvas-sketch
  updateProps(csProps: CanvasSketchProps) {
    Object.assign(this.props, csProps, {
      settings: this.settings,
      context: this.dContext,
    });
  }

  get canvasSketchSettings() {
    const {
      canvas,
      canvas: { animation, dimensions: size },
    } = this.settings;

    const duration = animation.duration || null;
    const totalFrames = animation.totalFrames || null;
    const canvasSettings: CanvasSketchSettings = {};

    // Set dimensions if they are provided
    if (size.width || size.height)
      canvasSettings.dimensions = [
        size.width || window.innerWidth,
        size.height || window.innerHeight,
      ];
    else delete size.units;

    delete size.width;
    delete size.height;

    Object.assign(canvasSettings, {
      ...canvas.render,
      ...canvas.dimensions,
      ...canvas.export,
      ...{
        ...animation,
        frame: this.props.frame ?? 0,
        duration,
        totalFrames: duration ? undefined : totalFrames,
      },
      p5: this.options.p5 ? { p5 } : undefined,
    });

    return canvasSettings;
  }
  //#endregion

  //#region Resources and plugins
  async createResourcesAndPlugins(change: SketchSettingsChange<TSettings>) {
    // Create resource instances
    this.props.resources = (await this.createResourceInstances(change)) as any;

    // Create plugin APIs
    const apis = await this.createPluginApis(change);

    // Dispose the previous APIs if they exist
    for (const name in this.plugins.instances) delete this.props[name];

    // Update the props object with the final APIs
    mergeToOrigin(this.props, apis as any);
  }

  //#region Resources
  resources: {
    factories: Record<string, Resource>;
    instances: Record<string, ResourceInstance>;
  } = {
    factories: {},
    instances: {},
  };

  async createResourceFactories() {
    const { resources } = this.options;

    if (resources) {
      this.settings.resources ??= {};

      // Instantiate resource factories
      for (const name in resources) {
        const ctor = resources[name] as Ctor<Resource>;
        const resource = (this.resources.factories[name] = new ctor());

        resource.name = name;

        // Assign the defaults
        if (!this.settings.resources[name])
          this.settings.resources[name] = {} as any;
        defaults(this.settings.resources[name], resource.defaults);

        if (resource.loadBindings) await resource.loadBindings(this);
      }
    }
  }

  async createResourceInstances(change: SketchSettingsChange<TSettings>) {
    const { instances, factories } = this.resources;

    for (const name in factories) {
      const factory = factories[name];
      let options = this.settings.resources[name] as ResourceOptions;

      // If no change or the change affects the plugin - create the API
      // TODO: Check if resource changes work
      if (change.affected(`resources.${name}` as any)) {
        const instance = instances[name];

        // Dispose the previous API if it exists
        if (instance) {
          await instance.dispose();
          delete instances[name];
        }

        if (!defaultTrue(options.enable)) continue;

        // Create the new instance - any data copying should be done inside the plugin
        // If it fails - try again on body click, the permission might be required
        await tryThenOnBodyClick(async () => {
          instances[name] = await factory.createInstance(options);
          instances[name].name = name;
        });
      }
    }

    return instances;
  }

  prepareResourcesBindings() {
    const { resources } = this.options;

    if (!resources) return [];

    let resourceBindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(this.resources.factories)) {
      if (instance.bindings)
        resourceBindings.push(
          mapObject(instance.bindings, (key, value) => [
            `resources.${name}.${key}`,
            value,
          ]), // Add the plugin prefix to the path
        );
    }

    return resourceBindings;
  }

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
  //#endregion

  //#region Plugins
  plugins: {
    instances: Record<string, Plugin>;
    apis: Record<string, PluginAPI>;
  } = {
    instances: {},
    apis: {},
  };

  async createPluginInstances() {
    const { plugins } = this.options;

    if (plugins) {
      this.settings.plugins ??= {};

      // Instantiate plugins
      for (const name in plugins) {
        const ctor = plugins[name] as Ctor<Plugin>;
        const plugin = (this.plugins.instances[name] = new ctor());

        // Assign the defaults
        if (!this.settings.plugins[name])
          this.settings.plugins[name] = {} as any;
        defaults(this.settings.plugins[name], plugin.defaults);

        if (plugin.loadBindings) await plugin.loadBindings(this);
      }
    }
  }

  async createPluginApis(change: SketchSettingsChange<TSettings>) {
    const { instances, apis } = this.plugins;

    for (const name in instances) {
      const instance = instances[name];
      let options = this.settings.plugins[name] as PluginOptions;

      // If no change or the change affects the plugin - create the API
      // TODO: Check if resource change triggers the plugin change
      if (
        change.affected(`plugins.${name}` as any) ||
        change.affected(`resources.${options.resource}` as any)
      ) {
        const api = apis[name];

        // Dispose the previous API if it exists
        if (api) {
          await api.dispose();
          delete apis[name];
        }

        if (!defaultTrue(options.enable)) continue;

        // Create the new API - any data copying should be done inside the plugin
        apis[name] = await instance.createApi(options, this);
      }
    }

    return apis;
  }

  preparePluginBindings() {
    const { plugins } = this.options;

    if (!plugins) return [];

    let pluginBindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(this.plugins.instances)) {
      if (instance.bindings)
        pluginBindings.push(
          mapObject(instance.bindings, (key, value) => [
            `plugins.${name}.${key}`,
            value,
          ]), // Add the plugin prefix to the path
        );
    }

    return pluginBindings;
  }
  //#endregion
  //#endregion

  //#region Getters and setters
  get sketch() {
    return this.store.sketch;
  }

  set sketch(value: Sketch<TSettings>) {
    this.store.sketch = value;
  }

  get bindings() {
    const { bindings } = this.options;

    return [
      ...this.prepareResourcesBindings(),
      ...this.preparePluginBindings(),
      ...arrayOrObject(bindings),
      IgraDefaults.bindings ?? {},
    ];
  }

  get paneOptions(): SketchPaneOptions<TSettings> {
    const { pane, ignore } = this.options;

    return {
      ...(IgraDefaults.pane ?? {}),
      ...(pane ?? {}),
      bindings: this.bindings,
      ignore: ignore ?? [],
    };
  }
  //#endregion
}
