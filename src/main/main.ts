import $ from 'jquery';
import canvasSketch from 'canvas-sketch';
import { mergeToOrigin } from '@core/merge.js';
import {
  SketchPaneBindings,
  SketchSettings,
  SketchSettingsChange,
} from '@core/types/sketch/index.js';
import { ProjectionMapping } from './projection/index.js';
import { hideMessageBar, showMessageBar } from './ui/messagebar.js';
import { SketchPane } from './sketchpane/index.js';
import {
  Plugin,
  PluginCtors,
  PluginOptions,
  PluginsFromCtors,
} from '../internal/plugins/index.js';
import { mapObject } from '@core/object.js';
import { defaults } from '@core/defaults.js';
import { arrayOrObject, defaultTrue } from '@core/misc.js';
import { CanvasSketchSettings } from 'canvas-sketch-types/canvas-sketch/lib/core/SketchManager.js';
import { documentReady, tryThenOnBodyClick } from '@core/dom.js';
import { DrawingContext } from '@core/types/DrawingContext.js';
import { IgraDefaults } from './defaults.js';
import { WebGLRenderer } from 'three';
import _p5 from 'p5';
import {
  CSProps,
  MainSketchInit,
  SketchContext,
  SketchLife,
  SketchLifeObject,
  SketchOptions,
  SketchRender,
  SketchRuntime,
} from '@core/types/sketch/runtime/index.js';
import { Ctor } from '@core/types/Ctor.js';
import { banner } from '@core/internal/banner.js';
import { matchFromArray } from '@core/regex.js';
import _ from 'lodash';
import { Resource, ResourceCtors } from '@core/resources/types/Resource.js';
import { ResourceOptions } from '@core/resources/types/ResourceOptions.js';
// import { enableWebGLCanvas } from '@core/gl2d';

// TODO: Composition layering - create a layering system for sketches - with an option to import and export igra runtimes as layers
// PROJECT: Scenes - ability to create multiple scenes depending on the sketch time/frame - with an option to import and export igra runtimes as scenes
// PROJECT: Effects - create global effects for sketches - provided in options
// PROJECT: Video audio export - using canvas and audio resources
// TODO: Resources - create global resources for sketches - provided in options

export async function igra<
  TSettings extends SketchSettings<PluginsFromCtors<TPlugins>>, // Settings object
  TPlugins extends PluginCtors = any, // Plugins object - settings and apis will be inferred from this
  TResources extends ResourceCtors = any,
  // TLibs extends LibCtors = any
  TP5 extends object = any,
  TWebGLRenderer extends WebGLRenderer = any,
>(
  settings: TSettings, // Settings object
  life: SketchLife<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>, // Life cycle functions
  options?: SketchOptions<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>,
): Promise<
  SketchContext<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>
> {
  await banner(true);

  options = options ?? {};
  defaults(options, SketchOptions);
  defaults(settings, SketchSettings);

  let mainInit: MainSketchInit<
    TSettings,
    TPlugins,
    TResources,
    TP5,
    TWebGLRenderer
  >;
  let sketchLife: SketchLifeObject<
    TSettings,
    TPlugins,
    TResources,
    TP5,
    TWebGLRenderer
  >;
  const { p5, three, plugins, resources, pane, bindings } = options;

  //#region State break
  function didStateBreak(change: SketchSettingsChange<TSettings>) {
    const breaking = options.breaking ?? [];
    const predicate = matchFromArray(change.path, 'end');

    return (
      breaking.some(predicate) ||
      change.affects('canvas' as any) ||
      change.affects('plugins' as any) ||
      change.affects('projection' as any) ||
      change.affects('resources' as any)
    );
  }

  //#endregion

  //#region Create context
  if (!settings.name)
    throw new Error("The name property is required in the sketch's settings object (unique to each sketch).");

  // Context object
  const context: SketchContext<
    TSettings,
    TPlugins,
    TResources,
    TP5,
    TWebGLRenderer
  > = new SketchContext(settings);

  // Runtime object
  const runtime: SketchRuntime<TSettings> = {};

  // Assign the context to the global window object
  const IGRA = (window['IGRA'] = { context, runtime });
  //#endregion

  //#region Resources
  if (resources) {
    settings.resources ??= {};

    // Instantiate resource factories
    for (const name in resources) {
      const ctor = resources[name] as Ctor<Resource>;
      const resource = (context.resources.factories[name] = new ctor());

      resource.name = name;

      // Assign the defaults
      if (!settings.resources[name]) settings.resources[name] = {} as any;
      defaults(settings.resources[name], resource.defaults);

      if (resource.loadBindings) await resource.loadBindings(context);
    }
  }

  function prepareResourcesBindings() {
    if (!resources) return [];

    let resourceBindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(
      context.resources.factories,
    )) {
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

  async function createResourceInstances(
    change: SketchSettingsChange<TSettings>,
  ) {
    const { instances, factories } = context.resources;

    for (const name in factories) {
      const factory = factories[name];
      let options = settings.resources[name] as ResourceOptions;

      // If no change or the change affects the plugin - create the API
      // TODO: Check if resource changes work
      if (change.affects(`resources.${name}` as any)) {
        const instance = instances[name];

        // Dispose the previous API if it exists
        if (instance) {
          await instance.dispose();
          delete instances[name];
        }

        if (!defaultTrue(options.enable)) continue;

        // Create the new instance - any data copying should be done inside the plugin
        await tryThenOnBodyClick(async () => {
          instances[name] = await factory.createInstance(options);
          instances[name].name = name;
        });
      }
    }

    return instances;
  }
  //#endregion

  //#region Plugins
  if (plugins) {
    settings.plugins ??= {};

    // Instantiate plugins
    for (const name in plugins) {
      const ctor = plugins[name] as Ctor<Plugin>;
      const plugin = (context.plugins.instances[name] = new ctor());

      // Assign the defaults
      if (!settings.plugins[name]) settings.plugins[name] = {} as any;
      defaults(settings.plugins[name], plugin.defaults);

      if (plugin.loadBindings) await plugin.loadBindings(context);
    }
  }

  function preparePluginBindings() {
    if (!plugins) return [];

    let pluginBindings: SketchPaneBindings[] = [];

    for (const [name, instance] of Object.entries(context.plugins.instances)) {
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

  async function createPluginApis(change: SketchSettingsChange<TSettings>) {
    const { instances, apis } = context.plugins;

    for (const name in instances) {
      const instance = instances[name];
      let options = settings.plugins[name] as PluginOptions;

      // If no change or the change affects the plugin - create the API
      // TODO: Check if resource change triggers the plugin change
      if (
        change.affects(`plugins.${name}` as any) ||
        change.affects(`resources.${options.resource}` as any)
      ) {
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

  //#region UI related
  // runtime.contextMenu: VanillaContextMenu;

  //#region Message bars
  function messageBars() {
    // Projection mapping message bars
    if (runtime.projection.options.enable && !runtime.projection.anySurfaces)
      showMessageBar(
        'no-surfaces',
        'No mapping surfaces - add surface or cancel mapping',
        'warning',
      );
    else hideMessageBar('no-surfaces');
  }
  //#endregion
  //#endregion

  //#region Mouse actions
  // LOW: Complete mouse drag support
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

  //#region Projection mapping
  runtime.projection = new ProjectionMapping(settings.projection);
  //#endregion

  //#region Start the system - or state broke
  // Initialize the system - run at the beginning and whenever the state breaks (settings change defined by 'breaking' option)
  async function startOrStateBroke(
    createExtensions: boolean = true,
    change: SketchSettingsChange<TSettings> = new SketchSettingsChange(),
  ) {
    $('.loader').hide();

    // -----------------------------------
    // ORDER OF EXECUTION IS IMPORTANT
    // -----------------------------------

    // Create extensions according to changes - or all of them at the beginning
    if (createExtensions) {
      // Create resource instances
      context.props.resources = (await createResourceInstances(change)) as any;

      // Create plugin APIs
      const apis = await createPluginApis(change);

      // Dispose the previous APIs if they exist
      for (const name in context.plugins.instances) delete context.props[name];

      // Update the props object with the final APIs
      mergeToOrigin(context.props, apis as any);
    }

    await initCanvasSketch();

    //#region UI Related + Projection Mapping
    // Message bars
    messageBars();

    // If the mapping settings have changed, refresh the mapping
    if (change.affects('mapping' as any)) runtime.projection.refresh();

    // Context menu
    // if (runtime.contextMenu) runtime.contextMenu.off(); // Remove old one
    // if (runtime.projection.options.enable)
    //   runtime.contextMenu = createContextMenu(context); // Create new one
    //#endregion
  }
  //#endregion

  //#region Determine sketch life cycle object depending on the arguments - and initialize
  // We must initialize as well in order to automatically detect what was provided as life
  let _firstInit = true;
  async function initializeLife() {
    if (typeof life == 'object') sketchLife = life;
    else mainInit = life;
    const init = sketchLife?.init || mainInit;
    const result = await init({
      ...context.props,
      first: _firstInit,
      resources: context.resources.instances as any,
    });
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
        frame: context.props.frame ?? 0,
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
    Object.assign(context.props, csProps, {
      settings,
      context: context.drawing,
    });
  }
  //#endregion

  //#region Create Drawing Context
  function createDrawingContext(csProps: CSProps<TP5>) {
    const { context: setting } = settings.canvas.render;
    const dContext: DrawingContext<TP5, TWebGLRenderer> = (context.drawing = {
      p: csProps.p5,
      d2: setting != 'webgl' ? (csProps.context as any) : undefined,
      // CONSIDER: gl2d context
      // d3:
      //   contextSetting == 'webgl'
      //     ? (enableWebGLCanvas(csProps.context) as any)
      //     : undefined,
      gl: setting == 'webgl' ? (csProps.context as any) : undefined,
      three:
        setting == 'webgl' && three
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
    if (runtime.sketchManager) {
      runtime.sketchManager.unload();
      runtime.sketchManager.unmount();
      runtime.sketchManager.destroy();

      if (context.drawing?.three) context.drawing.three.dispose();
      if (sketchLife?.clean) sketchLife.clean(context.props);
    }
  }
  //#endregion

  //#region Create render function
  function createRenderFunction() {
    let render: SketchRender<
      TSettings,
      TPlugins,
      TResources,
      TP5,
      TWebGLRenderer
    >;
    if (settings.projection?.enable) {
      render = ({ d2, width, height }) => {
        d2.clearRect(0, 0, width, height);

        if (settings.projection?.multi) {
          // Multi display projection mapping
          // Call the render function with a multi display projection mapping callback
          sketchLife.render({
            ...context.props,
            multiMapping: (...displays) =>
              runtime.projection.render(context.drawing, ...displays),
          });
        } else {
          // Single display projection mapping
          if (runtime.projection.anySurfaces)
            runtime.projection.render(context.drawing, (dContext) => {
              sketchLife.render({ ...context.props, context: dContext });
            });
        }
      };
    } else render = () => sketchLife.render(context.props); // Simple render
    return render;
  }
  //#endregion

  //#region RUN CANVAS-SKETCH
  async function initCanvasSketch() {
    // Clean up previous sketch
    disposePreviousSketch();

    // Create canvas settings object
    const canvasSettings = prepareCSSettings();

    // Run canvas sketch and assign the sketch manager to the context
    runtime.sketchManager = await canvasSketch(
      async (firstProps: CSProps<TP5>) => {
        // const { p5: p, width, height } = firstProps;

        const dContext = createDrawingContext(firstProps);

        // Assign first canvas-sketch props + settings + drawing context
        Object.assign(context.props, {
          ...firstProps, // First canvas-sketch props
          settings, // Settings object
          context: dContext, // Drawing context
          ...dContext, // Deconstruct drawing context as well
        });

        // Initialize projection mapping
        runtime.projection.init(dContext);

        // Preload resources if provided (call for sketchLife.preload)
        await preload();

        // Initialize the sketch (call for sketchLife.init)
        await initializeLife();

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

            // Call the resize function if provided
            if (sketchLife?.resize) sketchLife.resize(context.props);
          },
          render: (csProps: CSProps<TP5>) => {
            updateContextProps(csProps);

            runtime.pane?.fpsBegin();
            render(context.props);
            runtime.pane?.fpsEnd();
          },
        };
      },
      canvasSettings,
    );
  }
  //#endregion
  //#endregion

  // Wait for the document to be ready
  await documentReady();

  // Set the title
  document.title = `${settings.name}`;

  // First start
  await startOrStateBroke();

  //#region Session settings
  // TODO: Merge sketch and its settings as a global object
  const storedSettings = context.session.settings;
  // Origin settings = the settings provided by the user in their code
  const originalSettings = context.session.originalSettings;
  // Check if the settings are loyal to the original settings
  const loyalToOrigin = !!originalSettings && _.isEqual(settings, originalSettings);

  if (loyalToOrigin) {
    if (storedSettings) mergeToOrigin(settings, storedSettings);
  } else {
    context.session.originalSettings = settings;
    context.session.settings = settings;
  }
  //#endregion

  //#region Sketch pane
  // Create the sketch pane
  const paneBindings: SketchPaneBindings[] = arrayOrObject(
    bindings ?? pane?.bindings,
  );
  runtime.pane = new SketchPane(
    {
      ...pane,
      bindings: [
        ...prepareResourcesBindings(),
        ...preparePluginBindings(),
        ...paneBindings,
        IgraDefaults.bindings ?? {},
      ],
      ...(IgraDefaults.pane ?? {}),
    },
    settings,
    context.session.sketch,
  );

  runtime.pane.onSketchChanged.subscribe((sketch) => {
    context.session.sketch = sketch;
  });

  runtime.pane.onReset.subscribe(() => {
    mergeToOrigin(settings, context.session.originalSettings);
  });

  // Subscribe to the pane's settings change (every change to the settings object will be reflected in the pane)
  runtime.pane.onSettingsChanged.subscribe((change) => {
    context.session.settings = settings;
    if (didStateBreak(change)) startOrStateBroke(true, change);
  });

  // Initialize the pane
  await runtime.pane.init();

  // Show the pane
  runtime.pane.show();
  //#endregion

  //#region Projection mapping
  // Subscribe to the mapping changes
  runtime.projection.onChanged.subscribe(() => {
    context.session.settings = settings;
    startOrStateBroke(false);
  });
  //#endregion

  // TODO: Resolve events implementation
  if (sketchLife?.events) sketchLife.events(context.props);

  // Resize event
  // CONSIDER: Is state break necessary on every resize?
  // $(window).on('resize', () => {
  //   if (sketchLife?.resize) sketchLife.resize(context.props);

  //   startOrStateBroke();
  // });

  console.log('Context & runtime (accessible via the IGRA global variable):');
  console.dir(IGRA);

  return context;
}

//#region Double buffering and async support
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
//     ...context,
//     d2: offscreen.context,
//     // How do we implement p5?
//   };

//   function renderOffscreenToMain() {
//     context.d2.clearRect(0, 0, width, height);
//     context.d2.drawImage(offscreen.canvas, 0, 0, width, height);
//   }

//   function prepareDBProps(
//     props: Props<TSettings, TPlugins, TResources, TP5, TWebGLRenderer>,
//   ) {
//     return {
//       ...props,
//       context: offscreen.context,
//       context: dbDContext,
//     };
//   }

//   // Check if the render function is async
//   const isAsync =
//     sketchLife.render({
//       ...context.props,
//       context: offscreen.context,
//       context: dbDContext,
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
//       runtime.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       asyncRender(prepareDBProps(props)).then(() => {
//         renderOffscreenToMain();

//         runtime.pane?.fpsEnd();
//       });
//     };
//   } else {
//     sketchRender = (props) => {
//       runtime.pane?.fpsBegin();

//       // Render the sketch to the offscreen canvas
//       sketchLife.render(prepareDBProps(props));

//       // Don't wait, it's synchronous
//       renderOffscreenToMain();

//       runtime.pane?.fpsEnd();
//     };
//   }
// } else
//   sketchRender = (props) => {
//     runtime.pane?.fpsBegin();

//     sketchLife.render(props);

//     runtime.pane?.fpsEnd();
//   };
//#endregion
