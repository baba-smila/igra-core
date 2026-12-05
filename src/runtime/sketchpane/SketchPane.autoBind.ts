import type { Pane } from 'tweakpane';
import type { BindingApi, BindingParams, ContainerApi } from '@tweakpane/core';
import { CANVAS_ROOTS, RUNTIME_ROOTS } from '@igrajs/core/types/sketch/SketchSettings.js';
import type { SketchSettings } from '@igrajs/core/types/sketch/SketchSettings.js';
import {
  SketchSettingsChange,
  type SketchSettingsChangeCallback,
} from '@igrajs/core/types/sketch/SketchSettingsChange.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';
import { someMatch } from '@igrajs/core/regex.js';
import { ColorRGBAs } from '@igrajs/core/art/style/color/class/Color.js';
import jQuery from 'jquery';
import { equationTextArea } from './equationTextArea.js';
import { globalPaths } from '../bindingPaths.js';
import { inferNumberParams } from './SketchPane.numbers.js';
import type { SketchPaneOptions } from './SketchPane.options.js';
import type { PaneBindingMap } from './SketchPane.types.js';

type SettingsObject = Record<string, unknown>;
type BindingNode = {
  object: SettingsObject;
  key: string;
  path: string;
  value: unknown;
  params: BindingParams;
  children?: BindingNode[];
  axes?: string[];
};

export function autoBind<TSettings extends SketchSettings>(
  pane: Pane,
  settings: TSettings,
  options: SketchPaneOptions<TSettings>,
  onChange: SketchSettingsChangeCallback<TSettings>,
  exclude?: string[],
  subPane?: string,
): PaneBindingMap {
  const sharedPaths = new SketchPaths(globalPaths);
  const paths = new SketchPaths<TSettings>(options);
  const include = subPane == null ? undefined : options.subPanes?.[subPane]?.include;
  const exclusions = exclude?.filter((path) => path != null) ?? [];
  const ancestors = new WeakSet<object>();
  const bindingMap: PaneBindingMap = {};
  let nodes = collect(settings);

  while (nodes.length === 1 && nodes[0].children) nodes = nodes[0].children;
  createBindings(nodes, pane, true);
  return bindingMap;

  function getParams(path: string): BindingParams {
    return {
      ...sharedPaths.getPathBindingParams(path),
      ...paths.getPathBindingParams(path),
    };
  }

  function matchesBranch(patterns: string[], path: string) {
    const parts = path.split('.');
    return parts.some((_, index) => someMatch(patterns, parts.slice(0, index + 1).join('.')));
  }

  function isIncluded(path: string) {
    return !include || matchesBranch(include, path);
  }

  function warn(path: string, reason: string) {
    console.warn(`[SketchPane.autoBind] Skipping "${path}": ${reason}`);
  }

  function collect(object: SettingsObject, parentPath = ''): BindingNode[] {
    ancestors.add(object);
    const result: BindingNode[] = [];
    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(object))) {
      if (!descriptor.enumerable) continue;
      const path = parentPath ? `${parentPath}.${key}` : key;
      if (paths.isPathIgnored(path) || sharedPaths.isPathIgnored(path)) continue;
      if (exclusions.length && matchesBranch(exclusions, path)) continue;
      if (!('value' in descriptor)) {
        warn(path, 'accessor properties are not supported');
        continue;
      }

      const value: unknown = descriptor.value;
      if (value == null) continue;
      const node: BindingNode = { object, key, path, value, params: getParams(path) };
      if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
        if (!isIncluded(path)) continue;
        if (typeof value === 'number' && !Number.isFinite(value)) {
          warn(path, 'expected a finite number');
          continue;
        }
      } else if (isSettingsObject(value)) {
        if (ancestors.has(value)) {
          warn(path, 'cyclic reference');
          continue;
        }
        node.children = collect(value, path);
        if (!node.children.length) continue;

        const keys = Object.keys(value);
        const allIncluded =
          keys.length === node.children.length && node.children.every((child) => !child.children);
        if (allIncluded && !Array.isArray(value)) {
          node.axes = nativeAxes(value);
          if (node.axes && !canUseNativeControl(node)) node.axes = undefined;
          if (node.axes || node.params.view || node.params.options) node.children = undefined;
        }
      } else {
        if (isIncluded(path))
          warn(path, `unsupported ${typeof value === 'object' ? 'class instance' : typeof value}`);
        continue;
      }
      result.push(node);
    }
    ancestors.delete(object);
    return result;
  }

  function createBindings(nodes: BindingNode[], parent: ContainerApi, root = false) {
    for (const node of nodes.filter((node) => !node.children)) {
      bindingMap[node.path] = createBinding(node, parent);
    }
    const branches = nodes.filter((node) => node.children);
    if (root && branches.length > 1) {
      const groups = [
        branches.filter(
          (node) => !RUNTIME_ROOTS.includes(node.key) && !CANVAS_ROOTS.includes(node.key),
        ),
        RUNTIME_ROOTS.flatMap((key) => branches.filter((node) => node.key === key)),
        CANVAS_ROOTS.flatMap((key) => branches.filter((node) => node.key === key)),
      ];
      for (const group of groups) {
        if (!group.length) continue;
        const tabs = parent.addTab({ pages: group.map(({ key }) => ({ title: key })) });
        group.forEach((node, index) => createBindings(node.children, tabs.pages[index]));
      }
    } else {
      for (const node of branches) {
        const title = /^\d+$/.test(node.key) ? `[${node.key}]` : node.key;
        const folder = parent.addFolder({ title, expanded: false });
        createBindings(node.children, folder);
        parent.addBlade({ view: 'separator' });
      }
    }
  }

  function createBinding(node: BindingNode, parent: ContainerApi): BindingApi {
    const { object, key, value, path, axes } = node;
    let params: BindingParams = { ...node.params };
    const options = params.options;
    const structuredSelection =
      isSettingsObject(value) &&
      isSettingsObject(options) &&
      Object.values(options).every((option) => typeof option === 'string');
    let currentSelection: string;
    let structuredValue = value;
    if (structuredSelection) {
      currentSelection = '__igra_current_selection__';
      while (Object.values(options).includes(currentSelection)) currentSelection += '_';
      let label = 'Current selection';
      while (Object.hasOwn(options, label)) label += ' ';
      params.options = { [label]: currentSelection, ...options };
    }
    if (typeof value === 'number' && !params.options && !params.view) {
      params = { ...inferNumberParams(value, path), ...params };
      if (node.params.step !== undefined && node.params.pointerScale === undefined) {
        delete params.pointerScale;
      }
    } else if (axes?.includes('x') && isSettingsObject(value)) {
      for (const axis of axes) {
        const axisValue = value[axis];
        if (typeof axisValue !== 'number')
          throw new TypeError(`Invalid vector axis "${path}.${axis}"`);
        const overrides = {
          ...numberParams(params),
          ...(isSettingsObject(params[axis]) ? params[axis] : {}),
          ...numberParams(getParams(`${path}.${axis}`)),
        };
        const axisParams: BindingParams = { ...inferNumberParams(axisValue, path), ...overrides };
        if (overrides.step !== undefined && overrides.pointerScale === undefined) {
          delete axisParams.pointerScale;
        }
        validateNumberParams(axisParams, `${path}.${axis}`);
        params[axis] = axisParams;
      }
    } else if (axes?.includes('r') && isSettingsObject(value)) {
      const rgb = ['r', 'g', 'b']
        .map((axis) => value[axis])
        .filter((v): v is number => typeof v === 'number');
      if (rgb.every((v) => v >= 0 && v <= 1) && rgb.some((v) => !Number.isInteger(v))) {
        params.color = { type: 'float', ...(isSettingsObject(params.color) ? params.color : {}) };
      }
    }
    validateNumberParams(params, path);
    const textarea = params.textarea;
    delete params.textarea;
    if (textarea) params = { rows: 3, ...params, multiline: true, readonly: true };

    function readValue() {
      const current = object[key];
      if (structuredSelection && isSettingsObject(current)) {
        structuredValue = current;
        return currentSelection;
      }
      if (isSettingsObject(current)) return { ...current };
      if (
        typeof current === 'string' &&
        !params.readonly &&
        !params.options &&
        params.view !== 'text'
      ) {
        const name = current.toLowerCase();
        if (Object.hasOwn(ColorRGBAs, name)) return ColorRGBAs[name].string;
      }
      return current;
    }

    // Tweakpane writes constrained values back even during refresh. Bind a view
    // buffer instead, committing to settings only for actual control changes.
    const target = { [key]: readValue() };
    if (params.readonly) Object.defineProperty(target, key, { get: readValue });
    let synchronizing = true;
    let binding: BindingApi;
    try {
      binding = parent.addBinding(target, key, params);
    } catch (cause) {
      throw new Error(`Cannot bind settings path "${path}"`, { cause });
    }
    const refresh = binding.refresh.bind(binding);
    binding.refresh = () => {
      synchronizing = true;
      try {
        if (!params.readonly) target[key] = readValue();
        refresh();
      } finally {
        synchronizing = false;
      }
    };
    synchronizing = false;
    binding.on('change', (event) => {
      if (synchronizing || params.readonly) return;
      const next = target[key];
      const previous = object[key];
      if (structuredSelection && next === currentSelection) {
        object[key] = structuredValue;
        onChange(new SketchSettingsChange(path, structuredValue, event.last, previous));
        return;
      }
      const components = axes && isSettingsObject(next) ? axes.map((axis) => next[axis]) : [next];
      if (
        components.some((component) => typeof component === 'number' && !Number.isFinite(component))
      ) {
        console.error(`[SketchPane.autoBind] Rejected non-finite edit at "${path}"`);
        binding.refresh();
        return;
      }
      if (axes && isSettingsObject(previous) && isSettingsObject(next)) {
        const changed = axes.filter((axis) => !Object.is(previous[axis], next[axis]));
        const oldValues = Object.fromEntries(changed.map((axis) => [axis, previous[axis]]));
        const previousGroup = { path, value: { ...previous } };
        if (!changed.length && event.last) {
          onChange(
            new SketchSettingsChange(path, previous, true, previousGroup.value, previousGroup),
          );
        }
        for (const axis of changed) previous[axis] = next[axis];
        for (const [index, axis] of changed.entries()) {
          onChange(
            new SketchSettingsChange(
              `${path}.${axis}`,
              next[axis],
              event.last && index === changed.length - 1,
              oldValues[axis],
              previousGroup,
            ),
          );
        }
      } else {
        object[key] = next;
        onChange(new SketchSettingsChange(path, next, event.last, previous));
      }
    });

    if (textarea) initTextarea(binding, object, key, path);
    return binding;
  }

  function initTextarea(binding: BindingApi, object: SettingsObject, key: string, path: string) {
    const value = binding.controller.value;
    if (
      'ticker' in value &&
      value.ticker &&
      typeof value.ticker === 'object' &&
      'disabled' in value.ticker
    ) {
      value.ticker.disabled = true;
    }
    const textarea = jQuery(binding.element).find('textarea');
    const commit = (text: string) => {
      object[key] = text;
      onChange(new SketchSettingsChange(path, text));
    };
    textarea.removeAttr('readonly').on('change', (event) => commit(event.target.value));
    equationTextArea(textarea[0], commit);
  }
}

function isSettingsObject(value: unknown): value is SettingsObject {
  if (!value || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return Array.isArray(value) || prototype === Object.prototype || prototype === null;
}

function nativeAxes(value: SettingsObject): string[] | undefined {
  const keys = Object.keys(value);
  const shapes = [
    ['x', 'y'],
    ['x', 'y', 'z'],
    ['x', 'y', 'z', 'w'],
    ['r', 'g', 'b'],
    ['r', 'g', 'b', 'a'],
  ];
  return shapes.find(
    (shape) =>
      shape.length === keys.length &&
      shape.every((key) => typeof value[key] === 'number' && Number.isFinite(value[key])),
  );
}

function numberParams(params: BindingParams): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(params).filter(([key]) =>
      ['min', 'max', 'step', 'format', 'keyScale', 'pointerScale'].includes(key),
    ),
  );
}

function canUseNativeControl(node: BindingNode) {
  if (node.params.readonly) return false;
  if (node.axes.includes('r') && Object.keys(numberParams(node.params)).length) return false;
  const axisKeys = node.axes.includes('x')
    ? ['min', 'max', 'step', 'format', 'keyScale', 'pointerScale', 'inverted']
    : [];
  return node.children.every((child) =>
    [...new Set([...Object.keys(node.params), ...Object.keys(child.params)])].every(
      (key) => axisKeys.includes(key) || Object.is(node.params[key], child.params[key]),
    ),
  );
}

function validateNumberParams(params: BindingParams, path: string) {
  for (const key of ['min', 'max', 'step']) {
    const value: unknown = params[key];
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value))) {
      throw new TypeError(`Invalid ${key} for settings path "${path}": expected a finite number`);
    }
  }
  if (typeof params.step === 'number' && params.step <= 0) {
    throw new RangeError(`Invalid step for settings path "${path}": expected a positive number`);
  }
  if (params.min !== undefined && params.max !== undefined && params.min > params.max) {
    throw new RangeError(`Invalid range for settings path "${path}": min exceeds max`);
  }
}
