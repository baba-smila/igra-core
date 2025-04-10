import { BindingParams } from '@tweakpane/core';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import { AnyPath, Path, PathType } from '@core/types/utils.js';

export type SketchPaneOptionsBase = {
  expanded?: boolean;
  buttons?: SketchPaneButtons;
};

export const SketchPaneOptionsBase: SketchPaneOptionsBase = {
  expanded: false,
};

export type SketchPaneOptions<TSettings extends SketchSettings = any> =
  SketchPaneOptionsBase & {
    hidden?: boolean;
    ignore?: AnyPath<TSettings>[];
    bindings?: SketchPaneBindings<TSettings> | SketchPaneBindings<TSettings>[];
    subPanes?: { [id: string]: SketchSubPaneOptions<TSettings> };
    socketTimeout?: number;
  };

export const SketchPaneOptions: SketchPaneOptions = {
  ...SketchPaneOptionsBase,
  socketTimeout: 3000,
};

export type SketchSubPaneOptions<TSettings extends SketchSettings = any> =
  SketchPaneOptionsBase & {
    include?: AnyPath<TSettings>[]; // Include these paths - means excluding them from main pane
  };

export const SketchSubPaneOptions: SketchSubPaneOptions = {
  ...SketchPaneOptionsBase,
};

export type SketchPaneButtonCallback = () => any;
export type SketchPaneButtonsRow = {
  [title: string]: SketchPaneButtonCallback;
};
export type SketchPaneButtons = SketchPaneButtonsRow[];

export type SketchPaneBindingParams = BindingParams & { preventInherit?: boolean }; // TODO: Solve this inheritance problem
export type SketchPaneBindings<T extends object = any> = {
  [path in Path<T>]?: PathType<T, path> extends object
    ? SketchPaneObjectBindings<PathType<T, path>>
    : SketchPaneBindingParams;
};
export type SketchPaneObjectBindings<T extends object = any> =
  | SketchPaneBindingParams
  | (SketchPaneBindingParams & SketchPaneBindings<T>);
// | PaneBindingParams
// | ReplaceValuesWithArrays<T, PaneBindingParams>;
