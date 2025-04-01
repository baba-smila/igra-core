import {
  SketchPaneBindings,
  SketchSubPaneOptions,
} from '@core/types/sketch/index.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { AnyPath } from '@core/types/utils.js';
import { PluginCtors } from '@core/internal/types/plugins/Plugin.js';
import { ResourceCtors } from '@core/resources/types/Resource.js';
import { ContextOptions as ToneContextOptions } from 'tone';
import { EffectCtors } from '@core/art/effects/index.js';
import { P5 } from './SketchLibs.js';

/**
 * Represents the configuration options for a sketch in the IGRA framework.
 *
 * The `SketchOptions` type allows developers to customize various aspects of a sketch's runtime,
 * including plugins, resources, effects, UI bindings, and library integrations. It provides
 * a modular and flexible way to define the behavior and usability of the sketch's runtime.
 *
 * ### Key Features:
 * - **Plugins**: Specifies the plugins to be used in the sketch, enabling additional functionality.
 * - **Resources**: Defines the resources (e.g., audio, video) required by the sketch.
 * - **Effects**: Defines the visual post-render effects to be applied on the sketch.
 * - **Bindings**: Configures the bindings for the sketch pane, allowing customization of UI controls.
 * - **Breaking Settings**: Specifies paths to settings that should break the state of the runtime and force a re-run.
 * - **Ignore Settings**: Specifies paths to settings that should be ignored and not be displayed in the pane.
 * - **Pane Configuration**: Provides options for organizing and customizing the sketch's settings pane, including visibility, expansion, and sub-panes for better organization.
 * - **Library Integrations**:
 *   - **p5**: Allows integration with the p5.js library for creative coding.
 *   - **tone**: Enables integration with the Tone.js library for audio synthesis and sequencing.
 * - **Boot Behavior**: Determines whether the sketch should start automatically or wait for manual execution - or when chaining multiple sketches together (used internally).
 *
 * @template TSettings - The settings object type used in the sketch.
 * @template TPlugins - The keys and types of plugins used in the sketch.
 * @template TResources - The keys and types of resources used in the sketch.
 * @template TEffects - The keys and types of effects applied in the sketch.
 */
export type SketchOptions<
  TSettings extends SketchSettings = any,
  TPlugins extends PluginCtors = any,
  TResources extends ResourceCtors = any,
  TEffects extends EffectCtors = any,
> = {
  /**
   * A collection of plugins to be used in the sketch.
   */
  plugins?: TPlugins;

  /**
   * A collection of resources required by the sketch.
   */
  resources?: TResources;

  /**
   * A collection of effects to be applied in the sketch.
   */
  effects?: TEffects;

  /**
   * Bindings for the sketch pane, allowing customization of the different UI controls.
   */
  bindings?: SketchPaneBindings<TSettings>;

  /**
   * Paths to settings that will cause the state to break if modified.
   */
  breaking?: AnyPath<TSettings>[];

  /**
   * Paths to settings that should be ignored and not displayed in the pane.
   */
  ignore?: AnyPath<TSettings>[];

  /**
   * Configuration for the sketch's pane, including visibility and sub-panes.
   */
  pane?: {
    /**
     * Whether the pane should be hidden.
     */
    hidden?: boolean;

    /**
     * Whether the pane and its controls should be expanded by default.
     */
    expanded?: boolean;

    /**
     * Sub-panes for organizing settings to separate panes.
     * Each sub-pane can have its own options and settings.
     * The keys are the IDs of the sub-panes, and the values are the options for each sub-pane.
     * The sub-panes can be used to group settings together for better organization and comfortability.
     */
    subPanes?: { [id: string]: SketchSubPaneOptions<TSettings> };
  };

  /**
   * Configuration for using the p5.js library.
   * Can be a boolean or your custom p5 namespace.
   * If set to true, IGRA's default p5 namespace will be used.
   */
  p5?: boolean | P5;

  /**
   * Configuration for using the Tone.js library.
   * Can be a boolean or custom Tone.js context options.
   */
  tone?: boolean | ToneContextOptions;

  /**
   * Whether the sketch should boot automatically.
   * If set to true, the sketch will start running immediately.
   * If set to false, the sketch will not start until the execute function is called on the life object.
   * This is set to false internally by IGRA when chaining multiple sketches together.
   */
  boot?: boolean;
};

export const SketchOptions: SketchOptions<any, any> = {
  plugins: {},
  resources: {},
  bindings: {},
  breaking: [],
  pane: {},
  p5: false,
  tone: false,
  boot: true,
};
