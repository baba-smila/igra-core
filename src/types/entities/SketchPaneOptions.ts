import { BindingParams } from '@tweakpane/core';
import { SketchSettings } from '@core/types/entities/SketchSettings.js';
import { Path, PathType } from '../utils.js';

export type PaneOptionsBase = {
  expanded?: boolean;
  buttons?: PaneButtons;
};

export const PaneOptionsBase: PaneOptionsBase = {
  expanded: false,
};

export type SketchPaneOptions<TSettings extends SketchSettings = any> =
  PaneOptionsBase & {
    hidden?: boolean;
    ignore?: Path<TSettings>[];
    bindings?: PaneBindings<TSettings> | PaneBindings<TSettings>[];
    subPanes?: { [id: string]: SubPaneOptions<TSettings> };
    socketTimeout?: number;
  };

export const SketchPaneOptions: SketchPaneOptions = {
  ...PaneOptionsBase,
  socketTimeout: 3000,
};

export type SubPaneOptions<TSettings extends SketchSettings = any> =
  PaneOptionsBase & {
    include?: Path<TSettings>[]; // Include these paths from the main pane
  };

export const SubPaneOptions: SubPaneOptions = {
  ...PaneOptionsBase,
};

export type PaneButtonCallback = () => any;
export type PaneButtonsRow = { [title: string]: PaneButtonCallback };
export type PaneButtons = PaneButtonsRow[];

export type PaneBindingParams = BindingParams & { inherit?: boolean };
export type PaneBindings<T extends object = any> = {
  [path in Path<T>]?: PathType<T, path> extends object
    ? PaneObjectBindings<PathType<T, path>>
    : PaneBindingParams;
};
export type PaneObjectBindings<T extends object = any> =
  | PaneBindingParams
  | (PaneBindingParams & PaneBindings<T>);
// | PaneBindingParams
// | ReplaceValuesWithArrays<T, PaneBindingParams>;
