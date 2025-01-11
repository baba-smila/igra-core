import $ from 'jquery';
import canvasSketch from 'canvas-sketch';
import {
  MainSketchInit,
  IgraContext,
  SketchLife,
  IgraOptions,
  SketchRender,
  SketchSettings,
} from './types';
import { mergeToOrigin } from '@igrajs/common/merge';
import { CSProps, SketchLifeObject } from './types';
import {
  Ctor,
  PaneBindings,
  SketchSettingsChange,
} from '@igrajs/common/types';
import { ProjectionMapping } from '@igrajs/core/mapping';
import { hideMessageBar, showMessageBar } from '@igrajs/core/messagebar';
import { SketchPane } from '@igrajs/core/sketchpane';
import { createContextMenu } from './contextMenu';
import { Plugin, PluginOptions, PluginsOptions } from './plugins';
import VanillaContextMenu from 'vanilla-context-menu';
import { mapObject } from '@igrajs/common/object';
import { defaults } from '@igrajs/common/defaults';
import { arrayOrObject, defaultTrue } from '@igrajs/common/util';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager';
import { documentReady } from '@igrajs/core/dom';
import { DrawingContext } from '@igrajs/core/dContext';
import { IgraDefaults } from './defaults';
import { WebGLRenderer } from 'three';
import _p5 from 'p5';
// import { enableWebGLCanvas } from '@igrajs/core/gl2d';

export async function igra<
  TSettings extends SketchSettings, // Settings object
>(
  settings: TSettings, // Settings object + various plugin options (inferred from plugins)
  life: SketchLife<TSettings>, // Life cycle functions
): Promise<IgraContext<TSettings>>;
export async function igra<
  TSettings extends SketchSettings, // Settings object
>(
  settings: TSettings, // Settings object + various plugin options (inferred from plugins)
  defaultSettings: TSettings, // Default settings object
  life: SketchLife<TSettings>, // Life cycle functions
): Promise<IgraContext<TSettings>>;
export async function igra<
  TSettings extends SketchSettings, // Settings object
  TPlugins extends object = any, // Plugins object - settings and apis will be inferred from this
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
>(
  settings: TSettings & PluginsOptions<TPlugins>, // Settings object + various plugin options (inferred from plugins)
  life: SketchLife<TSettings, TPlugins, TP5, TWebGLRenderer>, // Life cycle functions
  options?: IgraOptions<TSettings, TPlugins, TP5, TWebGLRenderer>,
): Promise<IgraContext<TSettings, TPlugins, TP5, TWebGLRenderer>>;
export async function igra<
  TSettings extends SketchSettings, // Settings object
  TPlugins extends object = any, // Plugins object - settings and apis will be inferred from this
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
>(
  settings: TSettings & PluginsOptions<TPlugins>, // Settings object + various plugin options (inferred from plugins)
  defaultSettings: TSettings, // Default settings object
  life: SketchLife<TSettings, TPlugins, TP5, TWebGLRenderer>, // Life cycle functions
  options?: IgraOptions<TSettings, TPlugins, TP5, TWebGLRenderer>,
): Promise<IgraContext<TSettings, TPlugins, TP5, TWebGLRenderer>>;
// export async function igra<
//   TSettings extends SketchSettings, // Settings object
//   TPlugins extends object = any, // Plugins object - settings and apis will be inferred from this
//   TP5 extends object = any,
//   TWebGLRenderer extends WebGLRenderer = any,
// >(
//   settings: TSettings | (TSettings & PluginsOptions<TPlugins>), // Settings object + various plugin options (inferred from plugins)
//   lifeOrDefaultSettings: SketchLife<TSettings, TPlugins, TP5, TWebGLRenderer>, // Life cycle functions
//   lifeOrOptions: IgraOptions<TSettings, TPlugins, TP5, TWebGLRenderer> = {},
//   options: IgraOptions<TSettings, TPlugins, TP5, TWebGLRenderer> = {},
// ): Promise<IgraContext<TSettings, TPlugins, TP5, TWebGLRenderer>> {
export async function igra<
  TSettings extends SketchSettings, // Settings object
  TPlugins extends object = any, // Plugins object - settings and apis will be inferred from this
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
>(
  settings: TSettings | (TSettings & PluginsOptions<TPlugins>), // Settings object + various plugin options (inferred from plugins)
  ...args: any[]
): Promise<IgraContext<TSettings, TPlugins, TP5, TWebGLRenderer>> {
  // #region Parse arguments
  let life: SketchLife<TSettings, TPlugins, TP5, TWebGLRenderer>;
  let defaultSettings: TSettings;
  let options: IgraOptions<TSettings, TPlugins, TP5, TWebGLRenderer>;

  function isLifeObject(obj: any): boolean {
    const lifeKeys = Object.keys(SketchLifeObject);

    return lifeKeys.some((key) => obj.hasOwnProperty(key));
  }

  switch (args.length) {
    case 1:
      life = args[0];
      break;
    case 2:
      if (typeof args[0] == 'function' || isLifeObject(args[0])) {
        life = args[0];
        options = args[1];
      } else if (typeof args[1] == 'function' || isLifeObject(args[1])) {
        defaultSettings = args[0];
        life = args[1];
      } else {
      }
      break;
    case 3:
      defaultSettings = args[0];
      life = args[1];
      options = args[2];
      break;
  }
  //#endregion

  //#region Apply defaults
  // Set the options object and apply the defaults
  options = options ?? {};
  defaults(options, IgraOptions);

  // Apply the default settings
  if (defaultSettings) defaults(settings, SketchSettings, defaultSettings);
  else defaults(settings, SketchSettings);
  //#endregion

  const { p5, three, plugins, pane, bindings } = options;
  let mainInit: MainSketchInit<TSettings, TPlugins, TP5, TWebGLRenderer>;
  let sketchLife: SketchLifeObject<TSettings, TPlugins, TP5, TWebGLRenderer>;

  //#region Create context
  const context: IgraContext<TSettings, TPlugins, TP5, TWebGLRenderer> = {
    settings,
    props: {} as any,
    // TODO: Add optional resources
    resources: {},
    plugin: {
      apis: {},
      instances: {},
    },
  };

  // Assign the context to the global window object
  window['IGRA'] = context;
  //#endregion

  //#region Plugins
  if (plugins) {
    const pluginOptions = settings as PluginsOptions<TPlugins>;

    // Instantiate plugins
    for (const key in plugins) {
      const ctor = plugins[key] as Ctor<Plugin>;
      const plugin = (context.plugin.instances[key] = new ctor());

      // Assign the defaults
      if (!pluginOptions[key]) pluginOptions[key] = {} as any;
      defaults(pluginOptions[key], plugin.defaults);

      if (plugin.loadBindings) await plugin.loadBindings();
    }
  }

  function preparePluginBindings() {
    if (!plugins) return [];

    let pluginBindings: PaneBindings[] = [];

    for (const [name, instance] of Object.entries(context.plugin.instances)) {
      if (instance.bindings)
        pluginBindings.push(
          mapObject(instance.bindings, (key, value) => [
            `${name}.${key}`,
            value,
          ]), // Add the plugin prefix to the path
        );
    }

    return pluginBindings;
  }

  async function createPluginApis(change: SketchSettingsChange<TSettings>) {
    const { instances, apis } = context.plugin;

    for (const name in instances) {
      const instance = instances[name];
      let options = settings[name] as PluginOptions;

      // If no change or the change affects the plugin - create the API
      if (change.affected(name as any)) {
        const api = apis[name];

        // Dispose the previous API if it exists
        if (api) {
          await api.dispose();
          delete apis[name];
        }

        if (!defaultTrue(options.enable)) continue;

        // Create the new API - any data copying should be done inside the plugin
        apis[name] = await instance.createApi(options, context);
      }
    }

    return apis;
  }
  //#endregion

  //#region UI related + Projection Mapping
  let contextMenu: VanillaContextMenu;

  //#region Sketch pane
  // TODO: Consider splitting pane logic from settings load logic
  // Create the sketch pane
  const paneBindings: PaneBindings[] = arrayOrObject(
    bindings ?? pane?.bindings,
  );
  context.pane = new SketchPane(
    {
      ...pane,
      bindings: [
        ...preparePluginBindings(),
        ...paneBindings,
        IgraDefaults.bindings ?? {},
      ],
      ...(IgraDefaults.pane ?? {}),
    },
    settings,
  );

  // CONSIDER: Breaking changes implementation
  // Subscribe to the pane changes
  context.pane.onChanged.subscribe((change) => {
    startOrStateChanged(true, change);
  });

  await context.pane.init();
  //#endregion

  //#region Projection mapping
  context.pMapping = new ProjectionMapping(settings.pMapping);

  // Subscribe to the mapping changes
  context.pMapping.onChanged.subscribe(() => {
    startOrStateChanged(false, new SketchSettingsChange('mapping.state', null));
  });
  //#endregion

  //#region Message bars
  function messageBars() {
    // Projection mapping message bars
    if (context.pMapping.options.enable && !context.pMapping.anySurfaces)
      showMessageBar(
        'no-surfaces',
        'No mapping surfaces - add surface or cancel mapping',
        'warning',
      );
    else hideMessageBar('no-surfaces');
  }
  //#endregion

  //#region Mouse actions
  // TODO: Complete mouse drag support
  // let dragOrigin: Vector;
  // $(document).on('mousedown', (e) => {
  //   dragOrigin = new Vector(e.clientX, e.clientY);
  //   context.props.mouseDrag = new Vector();
  // });
  // $(document).on('mousemove', (e) => {
  //   if (dragOrigin) {
  //     context.props.mouseDrag = new Vector(e.clientX, e.clientY).subtract(
  //       dragOrigin,
  //     );
  //   }
  // });
  // $(document).on('mouseup', () => {
  //   context.props.mouseDrag = null;
  // });
  //#endregion
  //#endregion

  //#region Start the system - or state changed
  // Initialize the system - run at the beginning and whenever the settings change
  async function startOrStateChanged(
    createPlugins: boolean = true,
    change: SketchSettingsChange<TSettings> = null,
  ) {
    $('.loader').hide();
    change = change || new SketchSettingsChange<TSettings>();

    // -----------------------------------
    // ORDER OF EXECUTION IS IMPORTANT
    // -----------------------------------

    // Create plugins according to changes - or all of them at the beginning
    if (createPlugins) {
      const apis = await createPluginApis(change);

      for (const name in context.plugin.instances) {
        delete context.props[name];
      }

      // Update the props object with the new or existing APIs
      mergeToOrigin(context.props, apis as any);
    }

    if (change.affected('canvas' as any)) {
      await runCanvasSketch(async () => {
        await initializeLife(change);
      });
    } else {
      await initializeLife(change);
    }

    // Only showing the panes here - after all settings have been filled up by the various processes
    if (!pane.hidden) await context.pane.showPanes();

    //#region UI Related + Projection Mapping
    // Message bars
    messageBars();

    // If the mapping settings have changed, refresh the mapping
    if (change.affected('mapping' as any)) context.pMapping.refresh();

    // Context menu
    if (contextMenu) contextMenu.off(); // Remove old one
    if (context.pMapping.options.enable)
      contextMenu = createContextMenu(context); // Create new one
    //#endregion
  }
  //#endregion

  //#region Determine sketch life cycle object depending on the arguments - and initialize
  // We must initialize as well in order to automatically detect what was provided as life
  let _firstInit = true;
  async function initializeLife(change: SketchSettingsChange<TSettings>) {
    if (typeof life == 'object') sketchLife = life;
    else mainInit = life;
    const init = sketchLife?.init || mainInit;
    const result = await init({ ...context.props, change, first: _firstInit });
    _firstInit = false;

    if (typeof result == 'function') {
      // If the main init function returns a function, assign the function to the render property
      // and assign the main init function to the init property
      sketchLife = {
        init: mainInit,
        render: result,
      };
    } else {
      // If the main init function returns an object, assign the object to the sketch life
      // And the main init function to the init property
      sketchLife = result;
      sketchLife.init = mainInit;
    }

    defaults(sketchLife, SketchLifeObject);
  }
  //#endregion

  //#region Preloading
  let _preloaded = false;
  async function preload() {
    if (_preloaded) return;
    if (sketchLife?.preload) await sketchLife.preload(context.props);
    _preloaded = true;
  }
  //#endregion

  //#region Canvas-sketch related
  //#region Prepare canvas-sketch settings
  function prepareCSSettings() {
    const {
      canvas,
      canvas: { animation, dimensions: size },
    } = settings;

    const frame = animation.frame || null;
    const time = animation.time || null;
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
        time,
        frame: time ? undefined : frame,
        duration,
        totalFrames: duration ? undefined : totalFrames,
      },
      p5: { p5: p5 ?? _p5 },
    });

    return canvasSettings;
  }
  //#endregion

  //#region Apply canvas-sketch props
  function updateContextProps(csProps: CSProps<TP5>) {
    Object.assign(context.props, csProps, { settings });
  }
  //#endregion

  //#region Create Drawing Context
  function createDrawingContext(csProps: CSProps<TP5>) {
    const { context: contextSetting } = settings.canvas.render;
    const dContext: DrawingContext<TP5, TWebGLRenderer> = (context.dContext = {
      p: csProps.p5,
      d2: contextSetting != 'webgl' ? (csProps.context as any) : undefined,
      // TODO: gl2d context
      // d3:
      //   contextSetting == 'webgl'
      //     ? (enableWebGLCanvas(csProps.context) as any)
      //     : undefined,
      gl: contextSetting == 'webgl' ? (csProps.context as any) : undefined,
      three:
        contextSetting == 'webgl' && three
          ? new three({
              context: csProps.context as WebGLRenderingContext,
            })
          : undefined,
    });

    if (dContext.three) dContext.three.setSize(csProps.width, csProps.height);
    return dContext;
  }
  //#endregion

  //#region Dispose previous sketch
  function disposePreviousSketch() {
    if (context.sketchManager) {
      context.sketchManager.unload();
      context.sketchManager.unmount();
      context.sketchManager.destroy();

      if (context.dContext?.three) context.dContext.three.dispose();
      if (sketchLife?.clean) sketchLife.clean(context.props);
    }
  }
  //#endregion

  //#region Create render function
  function createRenderFunction() {
    let render: SketchRender<TSettings, TPlugins, TP5, TWebGLRenderer>;
    if (settings.pMapping?.enable) {
      render = ({ d2, width, height }) => {
        d2.clearRect(0, 0, width, height);

        if (settings.pMapping?.multi) {
          // Multi display projection mapping
          // Call the render function with a multi display projection mapping callback
          sketchLife.render({
            ...context.props,
            multiMapping: (...displays) =>
              context.pMapping.render(context.dContext, ...displays),
          });
        } else {
          // Single display projection mapping
          if (context.pMapping.anySurfaces)
            context.pMapping.render(context.dContext, (dContext) => {
              sketchLife.render({ ...context.props, dContext });
            });
        }
      };
    } else render = () => sketchLife.render(context.props); // Simple render
    return render;
  }
  //#endregion

  //#region RUN CANVAS-SKETCH
  async function runCanvasSketch(init: () => Promise<void>) {
    // Clean up previous sketch
    disposePreviousSketch();

    // Create canvas settings object
    const canvasSettings = prepareCSSettings();

    // Run canvas sketch and assign the sketch manager to the context
    context.sketchManager = await canvasSketch(
      async (firstProps: CSProps<TP5>) => {
        // const { p5: p, width, height } = firstProps;

        const dContext = createDrawingContext(firstProps);

        // Assign first canvas-sketch props + settings + drawing context
        Object.assign(context.props, {
          ...firstProps, // First canvas-sketch props
          settings, // Settings object
          dContext, // Drawing context
          ...dContext, // Deconstruct drawing context as well
        });

        // Initialize projection mapping
        context.pMapping.init(dContext);

        // Preload resources if provided (call for sketchLife.preload)
        await preload();

        // Initialize the sketch (call for sketchLife.init)
        await init();

        // Create render function
        // Either a simple render or a projection mapped render will be returned
        const render = createRenderFunction();

        return {
          resize: (csProps: CSProps<TP5>) => {
            // If the dimensions are the same, do nothing
            const { width, height } = csProps;

            if (
              context.props.width === width &&
              context.props.height === height
            )
              return;

            // Update the state object
            updateContextProps(csProps);

            // p.resizeCanvas(width, height);

            startOrStateChanged(false);

            // Call the resize function if provided
            if (sketchLife?.resize) sketchLife.resize(context.props);
          },
          render: (csProps: CSProps<TP5>) => {
            updateContextProps(csProps);

            context.pane?.fpsBegin();
            render(context.props);
            context.pane?.fpsEnd();
          },
        };
      },
      canvasSettings,
    );
  }
  //#endregion
  //#endregion

  await documentReady();

  // Set the title
  document.title = `${settings.name}`;

  await startOrStateChanged();

  if (sketchLife?.events) sketchLife.events(context.props);

  console.log('Igra context:');
  console.dir(context);

  return context;
}

//#region Double buffering and async support
// CONSIDER: Add double buffering support for p5 with p5.Graphics
// let sketchRender: SketchRender<
//   TSettings,
//   TPlugins,
//   TP5,
//   TWebGLRenderer
// >;
// let dbDContext: DrawingContext;
// if (sketchLife.doubleBuffer) {
//   const offscreen = createCanvas(width, height, true);
//   dbDContext = {
//     ...dContext,
//     d2: offscreen.context,
//     // How do we implement p5?
//   };

//   function renderOffscreenToMain() {
//     dContext.d2.clearRect(0, 0, width, height);
//     dContext.d2.drawImage(offscreen.canvas, 0, 0, width, height);
//   }

//   function prepareDBProps(
//     props: Props<TSettings, TPlugins, TP5, TWebGLRenderer>,
//   ) {
//     return {
//       ...props,
//       context: offscreen.context,
//       dContext: dbDContext,
//     };
//   }

//   // Check if the render function is async
//   const isAsync =
//     sketchLife.render({
//       ...context.props,
//       context: offscreen.context,
//       dContext: dbDContext,
//     }) instanceof Promise;

//   if (isAsync) {
//     const asyncRender = sketchLife.render as SketchRender<
//       TSettings,
//       TPlugins,
//       TP5,
//       TWebGLRenderer,
//       true
//     >;

//     sketchRender = (props) => {
//       context.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       asyncRender(prepareDBProps(props)).then(() => {
//         renderOffscreenToMain();

//         context.pane?.fpsEnd();
//       });
//     };
//   } else {
//     sketchRender = (props) => {
//       context.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       sketchLife.render(prepareDBProps(props));

//       // Don't wait, it's synchronous
//       renderOffscreenToMain();

//       context.pane?.fpsEnd();
//     };
//   }
// } else
//   sketchRender = (props) => {
//     context.pane?.fpsBegin();

//     sketchLife.render(props);

//     context.pane?.fpsEnd();
//   };
//#endregion
