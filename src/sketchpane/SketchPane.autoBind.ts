import { Pane } from 'tweakpane';
import { globalBindings, globalIgnore } from './SketchPane.global.js';
import { BindingApi, ContainerApi, MonitorBindingValue } from '@tweakpane/core';
import '@igrajs/core/extensions/index.js';
import {
  CANVAS_ROOTS,
  RUNTIME_ROOTS,
  SketchSettings,
  SketchSettingsChange,
  SketchSettingsChangeCallback,
  SYSTEM_ROOTS,
} from '@igrajs/core/types/sketch/index.js';
import jQuery from 'jquery';
import { PaneBindingMap } from './SketchPane.types.js';
import { filterObject } from '@igrajs/core/object.js';
import '@igrajs/core/extensions/index.js';
import { matchFromArray } from '@igrajs/core/regex.js';
import { RGBA } from '@igrajs/core/art/style/index.js';
import { equationTextArea } from '@igrajs/core/sketchpane/equationTextArea.js';
import {
  SketchPaneOptions,
  SketchPaneBindings,
  SketchPaneObjectBindings,
  SketchPaneBindingParams,
} from './SketchPane.options.js';
// import '@igrajs/core/jquery/highlight-within-textarea';

// TODO: Rethink autobind
// Prebuild type definition
// Prebuild binding config - taking inheritance into account

export function autoBind<TSettings extends SketchSettings>(
  pane: Pane,
  settings: TSettings,
  options: SketchPaneOptions<TSettings>,
  onChange: SketchSettingsChangeCallback<TSettings>,
  exclude?: string[],
  subPane?: string,
): PaneBindingMap {
  const include = options.subPanes?.[subPane]?.include;
  const ignore = [...globalIgnore, ...(options.ignore || [])];

  let bindingConfig: SketchPaneBindings = globalBindings;
  if (options.bindings) {
    if (Array.isArray(options.bindings)) {
      options.bindings.forEach((b) => {
        bindingConfig = { ...bindingConfig, ...b };
      });
    } else {
      bindingConfig = { ...bindingConfig, ...options.bindings };
    }
  }

  const _onChange = (path: string, value: any) => {
    onChange(new SketchSettingsChange(path, value));
  };

  let { firstObject, filtered, parentPath, parentBindings } = getFirstVars();

  return createObjectBindings(
    firstObject,
    filtered,
    pane,
    bindingConfig,
    true,
    parentPath,
    parentBindings,
  );

  function getFirstVars() {
    let parentPath = '';
    let filtered = filterObject(settings, (path) => filterPath(path));
    let primitives: [string, any][];
    let objects: [string, any][];
    let firstObject = settings;
    let currentBindings: SketchPaneObjectBindings;
    let parentBindings: SketchPaneObjectBindings;

    do {
      const entries = Object.entries(filtered);
      primitives = entries.filter(([_, val]) => isPrimitive(val));
      objects = entries.filter(([_, val]) => !isPrimitive(val));
      if (primitives.length == 0 && objects.length == 1) {
        const key = objects[0][0];
        firstObject = firstObject[key] as any;
        filtered = filtered[key] as any;
        currentBindings = getBindings(
          currentBindings ?? bindingConfig,
          parentBindings,
          parentPath + key,
        );
        parentPath += key + '.';
        parentBindings = getParentBindings(currentBindings, parentBindings);
      }
    } while (primitives.length == 0 && objects.length == 1);

    return {
      firstObject,
      filtered,
      parentPath,
      parentBindings,
    };
  }

  function filterPath(path: string) {
    if (
      include &&
      !include.some((p) => p.startsWith(path) || path.startsWith(p))
    )
      return false;
    if (ignore?.some((p) => path.endsWith(p))) return false;
    if (exclude?.includes(path)) return false;

    return true;
  }

  function createPaneTabs(pane: Pane, objectEntries: [string, object][]) {
    return pane.addTab({
      pages: objectEntries.map(([key]) => ({
        title: key,
      })),
    });
  }

  function createObjectBindings(
    obj: any,
    filter: any,
    parent: ContainerApi,
    bindingConfig: SketchPaneObjectBindings,
    root: boolean,
    parentPath: string,
    parentBindings: SketchPaneObjectBindings,
  ): PaneBindingMap {
    let bindingMap: { [path: string]: BindingApi } = {};

    const filtered = Object.entries(obj).filter(
      ([key]) => filter[key] !== undefined,
    );

    // Add primitive bindings
    const primitives = filtered.filter(([, value]) => isPrimitive(value));
    // const parentType = obj.constructor.name;

    for (const [key, value] of primitives) {
      const path = `${parentPath}${key}`;

      let bindingParams = getBindings(bindingConfig, parentBindings, path);

      if (parentBindings)
        bindingParams = {
          ...parentBindings,
          ...bindingParams,
        } as SketchPaneBindingParams;

      bindingMap[parentPath + key] = createPrimitiveBinding(
        obj,
        key,
        value,
        path,
        parent,
        bindingParams,
      );
    }

    // TABS
    const objectEntries = filtered.filter(
      ([, value]) => !isPrimitive(value),
    ) as [string, object][];

    // If root - use tabs if there are multiple root objects
    if (root && objectEntries.length > 1) {
      createTabs(objectEntries, SYSTEM_ROOTS, true);
      createTabs(objectEntries, RUNTIME_ROOTS);
      createTabs(objectEntries, CANVAS_ROOTS);
    } else {
      // Otherwise, recursively add folders
      for (const [key, obj] of objectEntries) {
        const path = `${parentPath}${key}`;

        const bindingParams = getBindings(bindingConfig, parentBindings, path);
        parentBindings = getParentBindings(bindingParams, parentBindings);

        let title = key;
        const numKey = parseInt(key);
        if (!isNaN(numKey)) title = `[${numKey}]`;

        const folder = parent.addFolder({ title, expanded: false });
        const added = createObjectBindings(
          obj,
          filter[key],
          folder,
          bindingConfig,
          false,
          path + '.',
          parentBindings,
        );

        // Remove folder if no bindings were added
        if (!added) parent.remove(folder);
        // Add bindings to the bindings object otherwise
        else {
          Object.assign(bindingMap, added);

          parent.addBlade({
            view: 'separator',
          });
        }
      }
    }

    return Object.entries(bindingMap).length ? bindingMap : null;

    function createTabs(
      objectEntries: [string, object][],
      props: string[],
      filterPropsOut: boolean = false,
    ) {
      let filteredEntries: [string, object][];
      if (!filterPropsOut) {
        filteredEntries = objectEntries
          .filter(([key]) => props.includes(key))
          .sort(([a], [b]) => props.indexOf(a) - props.indexOf(b));
      } else {
        filteredEntries = objectEntries.filter(([key]) => !props.includes(key));
      }

      // Filter empty objects
      filteredEntries = filteredEntries.filter(
        ([_, obj]) => Object.keys(obj).length > 0,
      );

      if (filteredEntries.length == 0) return;

      let tabs = createPaneTabs(pane, filteredEntries);

      for (const [key, obj] of filteredEntries) {
        const path = `${parentPath}${key}`;

        const currentBindings = getBindings(
          bindingConfig,
          parentBindings,
          path,
        );
        parentBindings = getParentBindings(currentBindings, parentBindings);

        const tab = tabs.pages.find((page) => page.title == key);
        const added = createObjectBindings(
          obj,
          filter[key],
          tab,
          bindingConfig,
          false,
          path + '.',
          parentBindings,
        );

        // Remove tab if no bindings were added
        if (!added) tabs.pages.splice(tabs.pages.indexOf(tab), 1);
        // Add bindings to the bindings object otherwise
        else Object.assign(bindingMap, added);
      }
    }
  }

  function getParentBindings(
    bindings: SketchPaneObjectBindings,
    parentBindings: SketchPaneObjectBindings,
  ): SketchPaneObjectBindings {
    return {
      ...(parentBindings || {}),
      ...(!bindings?.preventInherit ? bindings : {}),
    } as any;
  }

  function getBindings(
    bindingConfig: SketchPaneObjectBindings,
    parentBindings: SketchPaneObjectBindings,
    propPath: string,
  ) {
    const predicate = matchFromArray(propPath, 'end');
    let match: [string, SketchPaneObjectBindings] = Object.entries(
      bindingConfig,
    ).find(predicate) as any;

    if (!match && parentBindings)
      match = Object.entries(parentBindings).find(predicate) as any;

    return match?.[1] ?? {};
  }

  function createPrimitiveBinding(
    obj: any,
    key: string,
    value: any,
    path: string,
    parent: ContainerApi,
    bindingParams: SketchPaneBindingParams,
  ) {
    const color = RGBA.resolve(value);
    const isColor = !!color || bindingParams?.view == 'color';
    const textarea = bindingParams?.textarea;

    if (textarea)
      bindingParams = {
        rows: 3,
        ...bindingParams,
        multiline: true,
        readonly: true,
      };

    let binding: BindingApi;
    if (value == null) obj[key] = ''; // Default to string if null
    if (color) obj[key] = color.string; //  Use rgba for colors

    if (bindingParams?.options)
      // List controller
      binding = parent.addBinding(obj, key, bindingParams);
    else if (typeof value == 'number') {
      // Number controller
      binding = parent.addBinding(obj, key, {
        min: 0,
        max: value.maxValue(),
        step: value.stepValue(),
        ...bindingParams,
      });
    } else if (isColor) {
      binding = parent.addBinding(obj, key, {
        view: 'color',
        color: { alpha: true },
        ...bindingParams,
      });
    } else {
      // Any other controller
      binding = parent.addBinding(obj, key, bindingParams);
    }

    if (textarea) initTextarea(binding, obj, key, path);

    binding.on('change', (ev) => {
      _onChange(path, ev.value);
    });

    if (value == null) obj[key] = null;

    return binding;
  }

  function initTextarea(
    binding: BindingApi,
    obj: any,
    key: string,
    path: string,
  ) {
    (
      binding.controller.valueController.value as MonitorBindingValue<any>
    ).ticker.disabled = true;
    const textarea = jQuery(binding.element).find('textarea');

    textarea.removeAttr('readonly').on('change', (ev) => {
      obj[key] = ev.target.value;
      _onChange(path, ev.target.value);
    });

    equationTextArea(textarea[0], (value) => {
      obj[key] = value;
      _onChange(path, value);
    });
  }
}
function isPrimitive(value: any): boolean {
  return (
    typeof value != 'function' &&
    (typeof value !== 'object' || value == null || value?.__primitive)
  );
}
