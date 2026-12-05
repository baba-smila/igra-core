import { BindingApi, ListItem } from '@tweakpane/core';

export type PaneList<T extends object> = {
  all: { [key: string]: T };
  state: PaneListState<T>;
  current?: T;
  emptyLabel: string;
  selectLabel: string;
  itemLabel: (item: T) => string;
};

export type PaneListState<T extends object = any> = {
  one?: T;
  empty: boolean;
  length: number;
  options?: ListItem<string>[];
  currentValue?: string;
  inputValue?: string;
};

export const emptyPaneListState: PaneListState = {
  empty: true,
  length: 0,
  currentValue: '',
  inputValue: '',
};

export type PaneBindingMap = {
  [path: string]: BindingApi;
};

export const PaneActions = {
  restart: '⟳ restart',
  restore: '♻ restore',
  export: '⇪ export',
  import: '⇩ import',
}
