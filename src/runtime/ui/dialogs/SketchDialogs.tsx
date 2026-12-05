import { createApp, defineComponent, ref, shallowReactive, watch } from 'vue';
import type { App, Ref, VNode } from 'vue';
import { DialogContent, DialogDescription, DialogRoot, DialogTitle, SliderRoot, SliderTrack, SliderRange, SliderThumb, TabsRoot, TabsList, TabsTrigger, TabsContent } from 'reka-ui';
import _ from 'lodash';
import { z } from 'zod';
import { SYSTEM_ROOTS } from '../../../types/sketch/SketchSettings.js';
import { SketchPaths } from '../../../types/sketch/SketchPaths.js';
import { changedSettingsPaths } from '../../settingsOperations.js';
import type { UnitType } from '../../csketch/types.js';
import { convertDistance } from '../../csketch/distances.js';
import {
  applyPageSize,
  convertPageSize,
  matchingPageSize,
  pageSizes,
  pageUnits,
} from './pageSize.js';
import './SketchDialogs.scss';
import { useDialogDrag } from './useDialogDrag.js';
import { DialogSelect } from './DialogSelect.js';
import { DialogColor } from './DialogColor.js';

export type SketchDialogKind = 'settings' | 'plugins' | 'resources';
export interface SketchDialogSource {
  getSettings: () => Record<string, unknown>;
  getPaths: () => SketchPaths;
  applySettings: (settings: Record<string, unknown>) => Promise<void>;
}
const titles: Record<SketchDialogKind, string> = {
  settings: 'Settings',
  plugins: 'Plugins',
  resources: 'Resources',
};
const unitLabels: Record<(typeof pageUnits)[number], string> = {
  px: 'Pixels (px)',
  mm: 'Millimeters (mm)',
  cm: 'Centimeters (cm)',
  in: 'Inches (in)',
  pt: 'Points (pt)',
  pc: 'Picas (pc)',
};

type Params = {
  label?: string;
  disabled?: boolean;
  readonly?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: Record<string, unknown>;
  textarea?: boolean;
};
type Field = {
  path: string;
  label: string;
  object: Record<string, unknown>;
  key: string;
  params: Params;
  options?: [string, unknown][];
  fallback?: string | number | boolean;
};
type Node = Field | { path: string; label: string; children: Node[] };

function displayLabel(label: string) {
  const acronyms: Record<string, string> = {
    gl: 'WebGL',
    svg: 'Capture SVG',
    fps: 'FPS',
    pixelsPerInch: 'Resolution (PPI)',
  };
  if (acronyms[label]) return acronyms[label];
  return label
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(?:bpm|url|fps|svg|ppi|ms|hz)\b/gi, (word) => word.toUpperCase())
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function collectControls(source: SketchDialogSource, kind: SketchDialogKind, settings: Record<string, unknown>): Node[] {
  const paths = new SketchPaths(source.getPaths());
  const ancestors = new WeakSet<object>();
  const optionalBuiltins = {
    name: '',
    gl: false,
    svg: false,
    seed: '0',
    vertical: false,
    animate: false,
    background: '',
  };

  function collect(object: Record<string, unknown>, parent = ''): Node[] {
    ancestors.add(object);
    const nodes: Node[] = [];
    const descriptors = Object.getOwnPropertyDescriptors(object);
    if (!parent && kind === 'settings') {
      for (const [key, fallback] of Object.entries(optionalBuiltins)) {
        if (!descriptors[key] || descriptors[key].value == null) {
          descriptors[key] = {
            enumerable: true,
            configurable: true,
            writable: true,
            value: fallback,
          };
        }
      }
    }
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (!descriptor.enumerable) continue;
      const path = parent ? `${parent}.${key}` : key;
      if (kind === 'settings' && ['gl', 'seed', 'vertical'].includes(path)) continue;
      if (kind === 'settings' && (path === 'export.image' || path === 'export.video')) continue;
      if (
        !parent &&
        (kind === 'settings'
          ? !SYSTEM_ROOTS.includes(key) || key === 'plugins' || key === 'resources'
          : key !== kind)
      )
        continue;
      if (paths.isPathIgnored(path)) continue;
      if (!('value' in descriptor)) {
        console.warn(`[Sketch dialogs] Skipping "${path}": accessor properties are not supported`);
        continue;
      }
      const value: unknown = descriptor.value;
      if (value == null) continue;
      const params: Params = {
        ...paths.getPathBindingParams(path),
      };
      if (params.step !== undefined && (!Number.isFinite(params.step) || params.step <= 0)) {
        throw new Error(`Invalid step for ${path}`);
      }
      if (params.options && typeof params.options === 'object') {
        nodes.push({
          path,
          key,
          object,
          label: params.label ?? key,
          params,
          options: Object.entries(params.options),
        });
      } else if (
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        (typeof value === 'number' && Number.isFinite(value))
      ) {
        nodes.push({ path, key, object, label: params.label ?? key, params, fallback: value });
      } else if (
        (_.isPlainObject(value) || Array.isArray(value)) &&
        !ancestors.has(value as object)
      ) {
        const children = collect(value as Record<string, unknown>, path);
        if (children.length || (kind === 'plugins' || kind === 'resources') && (parent === kind || (!parent && key === kind))) nodes.push({ path, label: params.label ?? key, children });
      } else {
        console.warn(`[Sketch dialogs] Skipping unsupported value at "${path}"`);
      }
    }
    ancestors.delete(object);
    return nodes;
  }
  return collect(settings);
}

interface DialogProps {
  kind: SketchDialogKind;
  titleId: string;
  close: () => void;
  state: { version: number; error: string; nodes: Node[]; busy: boolean; invalid: string[] };
  position: Ref<{ x: number; y: number }>;
  selectedTab: Ref<string>;
  update: (field: Field, value: unknown) => void;
  updateDimensions: (value: Record<string, unknown>, path: string) => void;
  apply: (close: boolean) => Promise<void>;
}

const NumberSlider = defineComponent(
  (props: { value: number; min: number; max: number; step: number; disabled: boolean; label: string; commit: (value: number) => void }) => {
    const current = ref([props.value]);
    watch(() => props.value, (value) => { current.value = [value]; });
    return () => (
      <SliderRoot class="igra-slider" min={props.min} max={props.max} step={props.step} modelValue={current.value} disabled={props.disabled}
        {...{
          'onUpdate:modelValue': (next: number[]) => { current.value = next; if (next.length) props.commit(next[0]); },
        }}
      >
        <SliderTrack class="igra-slider-track"><SliderRange class="igra-slider-range" /></SliderTrack>
        <SliderThumb class="igra-slider-thumb" aria-label={props.label} />
      </SliderRoot>
    );
  },
  { props: ['value', 'min', 'max', 'step', 'disabled', 'label', 'commit'] },
);

const SketchDialog = defineComponent(
  (props: DialogProps) => {
    const tab = props.selectedTab;
    const drag = useDialogDrag(props.position);
    let lastSize: { width: number; height: number } | undefined;
    function renderNode(node: Node, disabledGroup = false): VNode {
      if ('children' in node) {
        if (
          props.kind === 'settings' &&
          node.children.some((child) => 'path' in child && child.path === 'dimensions.width')
        ) {
          return renderDimensions(node);
        }
        return (
          <details class="igra-dialog-group">
            <summary>{displayLabel(node.label)}</summary>
            <div class="igra-dialog-group-content">{node.children.map((child) => renderNode(child, disabledGroup))}</div>
          </details>
        );
      }
      const value = node.object[node.key] ?? node.fallback;
      const disabled = disabledGroup || node.params.disabled || node.params.readonly ||
        (node.path === 'svg' && !!_.get(node.object, 'animate'));
      const label = node.params.label ?? displayLabel(node.label);
      let control: VNode;
      if (node.options) {
        const selected = node.options.findIndex(([, option]) => _.isEqual(option, value));
        control = (
          <DialogSelect
            label={label}
            disabled={disabled}
            value={String(selected)}
            change={(value: string) => {
              const index = Number(value);
              if (node.options[index]) props.update(node, _.cloneDeep(node.options[index][1]));
            }}
            options={[
              ...(selected < 0 ? [{ value: '-1', label: 'Current value' }] : []),
              ...node.options.map(([label], index) => ({ value: String(index), label: displayLabel(label) })),
            ]}
          />
        );
      } else if (typeof value === 'boolean') {
        control = (
          <input
            type="checkbox"
            disabled={disabled}
            checked={value}
            onChange={(event) => props.update(node, (event.target as HTMLInputElement).checked)}
          />
        );
      } else if (typeof value === 'number') {
        const sliderMin = node.params.min;
        const sliderMax = node.params.max;
        const useSlider = !['dimensions.width', 'dimensions.height'].includes(node.path) && sliderMin !== undefined && sliderMax !== undefined && sliderMax > sliderMin &&
          Number.isFinite(sliderMin) && Number.isFinite(sliderMax);
        const numberInput = (
          <input
            type="number"
            disabled={disabled}
            value={value}
            min={node.params.min}
            max={node.params.max}
            step={node.params.step ?? 'any'}
            onChange={(event) => {
              const input = event.target as HTMLInputElement;
              let schema = z.number().finite();
              if (node.params.min !== undefined) schema = schema.min(node.params.min);
              if (node.params.max !== undefined) schema = schema.max(node.params.max);
              if (!input.value.trim() || !schema.safeParse(input.valueAsNumber).success) {
                if (!props.state.invalid.includes(node.path)) props.state.invalid = [...props.state.invalid, node.path];
                props.state.error = `${displayLabel(node.label)} must be a valid number${node.params.min !== undefined ? ` ≥ ${node.params.min}` : ''}${node.params.max !== undefined ? ` and ≤ ${node.params.max}` : ''}.`;
                input.value = String(node.object[node.key] ?? node.fallback);
                return;
              }
              props.update(node, input.valueAsNumber);
            }}
          />
        );
        if (useSlider) {
          control = (
            <div class="igra-slider-control">
              <NumberSlider
                min={sliderMin}
                max={sliderMax}
                step={node.params.step ?? (Number.isInteger(value) ? 1 : 0.01)}
                value={Math.min(sliderMax, Math.max(sliderMin, value))}
                disabled={!!disabled}
                label={label}
                commit={(next: number) => props.update(node, next)}
              />
              {numberInput}
            </div>
          );
        } else control = numberInput;
      } else if (node.params.textarea) {
        control = (
          <textarea
            disabled={disabled}
            value={String(value)}
            onChange={(event) => props.update(node, (event.target as HTMLTextAreaElement).value)}
          />
        );
      } else if (typeof value === 'string' && (node.path === 'background' || /^#[\da-f]{6}$/i.test(value) || typeof node.fallback === 'string' && /^#[\da-f]{6}$/i.test(node.fallback))) {
        control = (
          <DialogColor value={value} label={label} disabled={!!disabled}
            change={(next: string) => props.update(node, next)} />
        );
      } else {
        control = (
          <input
            type="text"
            disabled={disabled}
            value={String(value)}
            onChange={(event) => props.update(node, (event.target as HTMLInputElement).value)}
          />
        );
      }
      if (typeof value === 'string' && (node.path === 'background' || /^#[\da-f]{6}$/i.test(value) || typeof node.fallback === 'string' && /^#[\da-f]{6}$/i.test(node.fallback))) {
        return <div class="igra-dialog-field" data-path={node.path}><span>{label}</span>{control}</div>;
      }
      return (
        <label class="igra-dialog-field" data-path={node.path}>
          <span>{label}</span>
          {control}
        </label>
      );
    }

    function renderDimensions(node: Extract<Node, { children: Node[] }>): VNode {
      const fields = node.children.filter((child): child is Field => !('children' in child));
      const byKey = (key: string) => fields.find((field) => field.key === key);
      const object = byKey('width')?.object;
      if (!object) return <div>{node.children.map((child) => renderNode(child))}</div>;
      const ppi = Number(object.pixelsPerInch ?? 72);
      const validResolution = Number.isFinite(ppi) && ppi > 0;
      const fullScreen = Number(object.width) === 0 && Number(object.height) === 0;
      const updateGroup = (operation: () => Record<string, unknown>, path: string) => {
        try {
          const next = operation();
          for (const key of ['width', 'height', 'bleed']) {
            if (!byKey(key) && !_.isEqual(next[key], object[key]))
              throw new Error(`${displayLabel(key)} is not available for editing`);
          }
          for (const field of fields) {
            const value = next[field.key];
            if (_.isEqual(value, object[field.key])) continue;
            if (field.params.disabled || field.params.readonly)
              throw new Error(`${displayLabel(field.label)} is read-only`);
            if (
              typeof value === 'number' &&
              ((field.params.min !== undefined && value < field.params.min) ||
                (field.params.max !== undefined && value > field.params.max))
            )
              throw new Error(`${displayLabel(field.label)} is outside its allowed range`);
          }
          props.updateDimensions(next, path);
          return true;
        } catch (error) {
          props.state.error = error instanceof Error ? error.message : String(error);
          return false;
        }
      };
      const width = byKey('width');
      const height = byKey('height');
      const units = byKey('units');
      const orientation = byKey('orientation');
      const disabled = (field?: Field) => !field || field.params.disabled || field.params.readonly;
      return (
        <div class="igra-page-settings">
          <p class="igra-dialog-hint">
            Match the viewport or choose a paper size and custom dimensions.
          </p>
          <label class="igra-dialog-field igra-dimensions-fullscreen">
            <span>Full screen</span>
            <input
              type="checkbox"
              checked={fullScreen}
              disabled={disabled(width) || disabled(height)}
              onChange={(event) => {
                const checked = (event.target as HTMLInputElement).checked;
                if (checked && Number(object.width) > 0 && Number(object.height) > 0)
                  lastSize = { width: Number(object.width), height: Number(object.height) };
                const units = (object.units || 'px') as UnitType;
                const size = lastSize ?? {
                  width: convertDistance(window.innerWidth, 'px', units, ppi),
                  height: convertDistance(window.innerHeight, 'px', units, ppi),
                };
                updateGroup(() => ({ ...object, width: checked ? 0 : size.width, height: checked ? 0 : size.height }), 'dimensions.width');
              }}
            />
          </label>
          {units && (
            <label class="igra-dialog-field" data-path={units.path}>
              <span>Units</span>
              <DialogSelect
                label="Units"
                value={String(object.units ?? 'px')}
                disabled={
                  disabled(units) || (!fullScreen && (disabled(width) || disabled(height))) || !validResolution
                }
                change={(value: string) => {
                  const nextUnits = value as UnitType;
                  const convertedSize = lastSize && convertPageSize({ ...object, ...lastSize }, nextUnits);
                  if (updateGroup(() => convertPageSize(object, nextUnits), units.path) && convertedSize)
                    lastSize = { width: Number(convertedSize.width), height: Number(convertedSize.height) };
                }}
                options={pageUnits
                  .filter(
                    (unit) => !units.options || units.options.some(([, value]) => value === unit),
                  )
                  .map((unit) => ({ value: unit, label: unitLabels[unit] }))}
              />
            </label>
          )}
          {!fullScreen && <div class="igra-dimensions-controls">
          <h3 class="igra-section-title">Dimensions</h3>
          <label class="igra-dialog-field">
            <span>Page size</span>
            <DialogSelect
              label="Page size"
              value={(validResolution && matchingPageSize(object)) || 'custom'}
              disabled={disabled(width) || disabled(height) || !validResolution}
              change={(size: string) => {
                if (size !== 'custom') updateGroup(() => applyPageSize(object, size), 'dimensions.width');
              }}
              options={[{ value: 'custom', label: 'Custom' }, ...pageSizes.map((size) => ({ value: size, label: size.toUpperCase() }))]}
            />
          </label>
          <div class="igra-dimension-pair">
            {width && renderNode(width)}
            <span class="igra-dimension-times" aria-hidden="true">×</span>
            {height && renderNode(height)}
          </div>
          {orientation && (
            <label class="igra-dialog-field" data-path={orientation.path}>
              <span>Orientation</span>
              <DialogSelect
                label="Orientation"
                value={String(object.orientation)}
                disabled={disabled(orientation)}
                change={(value: string) => {
                  updateGroup(() => {
                    const next: Record<string, unknown> = { ...object, orientation: value };
                    if (
                      typeof object.width === 'number' &&
                      typeof object.height === 'number' &&
                      object.width > 0 &&
                      object.height > 0 &&
                      !disabled(width) &&
                      !disabled(height)
                    ) {
                      next.width =
                        value === 'landscape'
                          ? Math.max(object.width, object.height)
                          : Math.min(object.width, object.height);
                      next.height =
                        value === 'landscape'
                          ? Math.min(object.width, object.height)
                          : Math.max(object.width, object.height);
                    }
                    return next;
                  }, orientation.path);
                }}
                options={['portrait', 'landscape']
                  .filter(
                    (value) =>
                      !orientation.options ||
                      orientation.options.some(([, option]) => option === value),
                  )
                  .map((value) => ({ value, label: displayLabel(value) }))}
              />
            </label>
          )}
          </div>}
          <div class="igra-dimensions-section">
            <h3 class="igra-section-title">Output</h3>
            {node.children
              .filter((child) => !('children' in child) && ['pixelsPerInch', 'bleed'].includes(child.key))
              .map((child) => renderNode(child))}
          </div>
          {validResolution && Number(object.width) > 0 && Number(object.height) > 0 && (
            <p class="igra-dialog-hint">
              Base size:{' '}
              {convertDistance(Number(object.width), (object.units || 'px') as UnitType, 'px', ppi)}{' '}
              ×{' '}
              {convertDistance(
                Number(object.height),
                (object.units || 'px') as UnitType,
                'px',
                ppi,
              )}{' '}
              px before bleed and pixel ratio
            </p>
          )}
          <div class="igra-dimensions-section">
            <h3 class="igra-section-title">Display</h3>
            {node.children
              .filter((child) => 'children' in child || !['width', 'height', 'units', 'orientation', 'pixelsPerInch', 'bleed'].includes(child.key))
              .map((child) => renderNode(child))}
          </div>
        </div>
      );
    }

    return () => {
      void props.state.version;
      return (
        <DialogRoot
          open
          modal={false}
          {...{
            'onUpdate:open': (open: boolean) => {
              if (!open && !props.state.busy) props.close();
            },
          }}
        >
          <DialogContent
            asChild
            class="igra-dialog igra-settings-dialog"
            onInteractOutside={(event: Event) => event.preventDefault()}
          >
            <section
              style={{ translate: `${drag.offset.value.x}px ${drag.offset.value.y}px` }}
              onKeydown={(event: KeyboardEvent) => {
                if (event.key === 'Escape' && !props.state.busy) {
                  event.stopPropagation();
                  props.close();
                }
              }}
            >
              <header class="igra-dialog-header" onPointerdown={drag.start}>
                <div>
                  <DialogTitle>{titles[props.kind]}</DialogTitle>
                  <DialogDescription>
                    Review your changes before applying them.
                  </DialogDescription>
                </div>
                <button
                  type="button"
                  disabled={props.state.busy}
                  aria-label={`Close ${titles[props.kind]}`}
                  onClick={props.close}
                >
                  &#215;
                </button>
              </header>
              <div class="igra-dialog-content" inert={props.state.busy} aria-busy={props.state.busy}>
                {props.state.error && <p role="alert">{props.state.error}</p>}
                {props.state.nodes.length ? (
                  props.kind === 'settings' || props.kind === 'plugins' || props.kind === 'resources'
                    ? renderTabs()
                    : props.state.nodes.map((node) => renderNode(node))
                ) : (
                  <p>No {props.kind} controls available.</p>
                )}
              </div>
              <footer class="igra-dialog-footer">
                <span>Changes are not applied until confirmed.</span>
                <div class="igra-dialog-actions">
                  <button type="button" disabled={props.state.busy} onClick={props.close}>Cancel</button>
                  <button type="button" disabled={props.state.busy} class="igra-dialog-primary" onClick={() => void props.apply(true)}>OK</button>
                  <button type="button" disabled={props.state.busy} onClick={() => void props.apply(false)}>Apply</button>
                </div>
              </footer>
            </section>
          </DialogContent>
        </DialogRoot>
      );
    };

    function renderTabs() {
      const groups = props.state.nodes.filter(
        (node): node is Extract<Node, { children: Node[] }> => 'children' in node,
      );
      const priority = ['name', 'background', 'animate', 'svg'];
      const fields = props.state.nodes
        .filter((node): node is Field => !('children' in node))
        .sort((a, b) => {
          const rank = (field: Field) => {
            const index = priority.indexOf(field.path);
            return index < 0 ? priority.length : index;
          };
          return rank(a) - rank(b);
        });
      const root = groups[0];
      const orderedGroups = [
        ...groups.filter((node) => node.path === 'dimensions'),
        ...groups.filter((node) => node.path !== 'dimensions'),
      ];
      const renderSections = (sections: Node[][]) => sections.filter((section) => section.length).map((section) => (
        <div class="igra-control-section">
          {section.map((node) => renderNode(node))}
        </div>
      ));
      const renderResources = (nodes: Node[]) => {
        const byKey = (key: string) => nodes.find((node) => !('children' in node) && node.key === key);
        const categories = [
          ['enable', 'enabled', 'autoStart'],
          ['source', 'url', 'device'],
          ['volume', 'mute'],
          ['loop', 'shuffle'],
        ];
        const used = new Set(categories.flat());
        const sections = categories.map((keys) => keys.map(byKey).filter((node): node is Node => !!node));
        sections.push(nodes.filter((node) => 'children' in node || !used.has(node.key)));
        return sections.filter((section) => section.length).map((section) => {
          const volume = section.find((node): node is Field => !('children' in node) && node.key === 'volume');
          const mute = section.find((node): node is Field => !('children' in node) && node.key === 'mute' &&
            typeof (node.object[node.key] ?? node.fallback) === 'boolean');
          return (
            <div class="igra-control-section">
              {volume && mute ? <div class="igra-volume-mute">{renderNode(volume)}{renderNode(mute)}</div>
                : section.map((node) => renderNode(node))}
            </div>
          );
        });
      };
      const renderPlugin = (nodes: Node[]) => {
        const priority = ['enable', 'enabled', 'resource'];
        const first = priority.flatMap((key) =>
          nodes.filter((node) => !('children' in node) && node.key === key),
        );
        return renderSections([
          first,
          nodes.filter((node) => !first.includes(node)),
        ]);
      };
      const entries = props.kind === 'settings'
        ? [
            ...(fields.length ? [{ value: 'general', label: 'General', content: () => renderSections([
              fields.filter((field) => ['name', 'background'].includes(field.key)),
              fields.filter((field) => ['animate', 'svg'].includes(field.key)),
              fields.filter((field) => !['name', 'animate', 'svg', 'background'].includes(field.key)),
            ]) }] : []),
            ...orderedGroups.map((node) => ({
              value: `group:${node.path}`,
              label: node.path === 'dimensions' ? 'Dimensions' : displayLabel(node.label),
              content: () =>
                node.path === 'dimensions' && node.children.some((child) => child.path === 'dimensions.width')
                  ? renderDimensions(node)
                  : node.children.map((child) => renderNode(child)),
            })),
          ]
        : (root?.children ?? []).map((node) => ({
            value: node.path,
            label: displayLabel(node.label),
            content: () => 'children' in node ? node.children.length
              ? props.kind === 'resources' ? renderResources(node.children) : renderPlugin(node.children)
              : <p>No controls available.</p> : renderNode(node),
          }));
      if (!entries.length) return <p>No {props.kind} controls available.</p>;
      const selected = entries.some((entry) => entry.value === tab.value) ? tab.value : entries[0].value;
      return (
        <TabsRoot modelValue={selected} {...{ 'onUpdate:modelValue': (value: string) => { tab.value = value; } }} class="igra-tabs">
          <TabsList class="igra-tabs-list" aria-label={titles[props.kind]}>
            {entries.map((entry) => <TabsTrigger class="igra-tab" value={entry.value}>{entry.label}</TabsTrigger>)}
          </TabsList>
          {entries.map((entry) => (
            <TabsContent class="igra-tab-content" value={entry.value}>
              {entry.content()}
            </TabsContent>
          ))}
        </TabsRoot>
      );
    }
  },
  {
    name: 'IgraSketchDialog',
    props: ['kind', 'titleId', 'close', 'state', 'update', 'updateDimensions', 'position', 'selectedTab', 'apply'],
  },
);

let nextId = 0;
let nextLayer = 110;

/** Mount independent, non-modal dialogs against a settings source. */
export function createSketchDialogs(
  source: SketchDialogSource,
  container: HTMLElement = document.body,
) {
  const dialogs = new Map<
    SketchDialogKind,
    { app: App; host: HTMLElement; previous: Element | null; refresh: () => void }
  >();
  const id = ++nextId;
  const positions = new Map<SketchDialogKind, Ref<{ x: number; y: number }>>();
  const tabs = new Map<SketchDialogKind, Ref<string>>();
  let disposed = false;

  function close(kind: SketchDialogKind) {
    const entry = dialogs.get(kind);
    if (!entry) return;
    const restoreFocus = entry.host.contains(document.activeElement);
    dialogs.delete(kind);
    entry.app.unmount();
    entry.host.remove();
    if (restoreFocus && entry.previous instanceof HTMLElement && entry.previous.isConnected)
      entry.previous.focus();
  }

  function open(kind: SketchDialogKind) {
    if (disposed) throw new Error('Sketch dialogs have been disposed');
    if (dialogs.has(kind)) return;
    let baseline = _.cloneDeep(source.getSettings());
    let draft = _.cloneDeep(baseline);
    const nodes = collectControls(source, kind, draft);
    const host = document.createElement('div');
    host.className = `igra-dialog-host igra-dialog-host-${kind}`;
    const bringToFront = () => {
      host.style.zIndex = String(++nextLayer);
    };
    host.addEventListener('pointerdown', bringToFront);
    host.addEventListener('focusin', bringToFront);
    bringToFront();
    const previous = document.activeElement;
    container.appendChild(host);
    const state = shallowReactive({ version: 0, error: '', nodes, busy: false, invalid: [] as string[] });
    const refresh = () => {
      if (!changedSettingsPaths(baseline, draft).length) {
        baseline = _.cloneDeep(source.getSettings());
        draft = _.cloneDeep(baseline);
      }
      state.nodes = collectControls(source, kind, draft);
      state.version++;
    };
    const app = createApp(SketchDialog, {
      kind,
      state,
      position: positions.get(kind) ?? (() => { const position = ref({ x: 0, y: 0 }); positions.set(kind, position); return position; })(),
      selectedTab: tabs.get(kind) ?? (() => { const selected = ref(''); tabs.set(kind, selected); return selected; })(),
      titleId: `igra-dialog-${id}-${kind}`,
      close: () => close(kind),
      update: (field: Field, value: unknown) => {
        field.object[field.key] = value;
        if (field.path === 'animate' && value === true) draft.svg = false;
        state.invalid = state.invalid.filter((path) => path !== field.path);
        state.error = state.invalid.length ? 'Correct invalid values before applying.' : '';
        refresh();
      },
      updateDimensions: (value: Record<string, unknown>) => {
        const dimensions = draft.dimensions as Record<string, unknown>;
        const updated = Object.keys(value).filter((key) => !_.isEqual(dimensions[key], value[key]));
        Object.assign(dimensions, value);
        state.invalid = state.invalid.filter((path) => !updated.some((key) => path === `dimensions.${key}`));
        state.error = state.invalid.length ? 'Correct invalid values before applying.' : '';
        refresh();
      },
      apply: async (shouldClose: boolean) => {
        if (state.busy) return;
        if (state.invalid.length) {
          state.error = 'Correct invalid values before applying.';
          return;
        }
        state.error = '';
        const paths = changedSettingsPaths(baseline, draft);
        const conflict = paths.find((path) => !_.isEqual(_.get(source.getSettings(), path), _.get(baseline, path)));
        if (conflict) {
          state.error = `${displayLabel(conflict)} changed outside this dialog. Cancel and reopen to review it.`;
          return;
        }
        if (draft.animate && draft.svg) {
          state.error = 'SVG capture is unavailable while animation is enabled.';
          return;
        }
        const dimensions = z.object({
          width: z.number().finite().min(0).optional(),
          height: z.number().finite().min(0).optional(),
          pixelsPerInch: z.number().finite().positive().optional(),
        }).safeParse(draft.dimensions);
        if (kind === 'settings' && draft.dimensions !== undefined &&
          (!dimensions.success ||
            (dimensions.data.width === 0) !== (dimensions.data.height === 0))) {
          state.error = 'Enter positive width, height and resolution, or use full screen.';
          return;
        }
        state.busy = true;
        try {
          const next = _.cloneDeep(source.getSettings());
          paths.forEach((path) => _.set(next, path, _.cloneDeep(_.get(draft, path))));
          if (paths.length) await source.applySettings(next);
          baseline = _.cloneDeep(source.getSettings());
          draft = _.cloneDeep(baseline);
          state.busy = false;
          if (shouldClose) close(kind);
          else refresh();
        } catch (error) {
          state.error = error instanceof Error ? error.message : String(error);
          state.busy = false;
        }
      },
    });
    app.config.idPrefix = `igra-${id}-${kind}`;
    dialogs.set(kind, { app, host, previous, refresh });
    try {
      app.mount(host);
    } catch (error) {
      close(kind);
      throw error;
    }
  }

  return {
    open,
    close,
    toggle(kind: SketchDialogKind) {
      if (dialogs.has(kind)) close(kind);
      else open(kind);
    },
    isOpen: (kind: SketchDialogKind) => dialogs.has(kind),
    rebuild() {
      dialogs.forEach((entry) => entry.refresh());
    },
    dispose() {
      [...dialogs.keys()].forEach(close);
      disposed = true;
    },
  };
}
