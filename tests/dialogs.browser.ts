import { SketchPane } from '../src/runtime/sketchpane/SketchPane.js';
import { createSketchDialogs } from '../src/runtime/ui/dialogs/index.js';
import { createActionDialogs } from '../src/runtime/ui/dialogs/ActionDialog.js';
import { changedSettingsPaths, replaceSettings } from '../src/runtime/settingsOperations.js';
import { globalPaths } from '../src/runtime/bindingPaths.js';
import { SketchPaths } from '../src/types/sketch/SketchPaths.js';
import _ from 'lodash';
import { nextTick } from 'vue';

export async function runDialogTests() {
  const passed: string[] = [];
  function check(condition: unknown, name: string) {
    if (!condition) throw new Error(name);
    passed.push(name);
  }
  const settings = {
    speed: 0.5,
    name: 'Dialog fixture',
    animate: false,
    gl: false,
    svg: false,
    seed: '0',
    background: '#ffffff',
    animation: { fps: 30, timeScale: 1 },
    export: { image: { type: 'jpeg', quality: 25 }, video: { fps: 30 } },
    dimensions: {
      width: 0.5,
      height: 1,
      units: 'mm',
      orientation: 'portrait',
      pixelsPerInch: 300,
      bleed: 2,
      pixelRatio: 1,
      scaleToView: true,
    },
    ignored: 99,
    plugins: { audio: { gain: 0.5, enabled: true, interval: 50, frequency: true, waveform: true, bpm: true, url: '', resource: 'mic', advanced: { volume: { algorithm: 'amplitude', threshold: 0.2 } } }, body: { active: true, choice: 'long' } },
    resources: { mic: { level: 0.25, volume: 50, mute: false, loop: false, shuffle: false, device: '', url: '', source: 'url', autoStart: false, enable: true }, camera: { enabled: true, mute: false } },
  };
  const pane = new SketchPane(
    {
      ignore: ['ignored'],
      bindings: {
        speed: { min: 0, max: 2, step: 0.25 },
        dimensions: { width: { min: 0, max: 500, step: 0.25 } },
        plugins: { audio: { gain: { min: 0, max: 1, step: 0.1 }, interval: { min: 0, max: 1000 }, frequency: { label: 'Analyze frequency' }, waveform: { label: 'Analyze waveform' }, bpm: { label: 'Analyze BPM' }, advanced: { volume: { algorithm: { options: { amplitude: 'amplitude', average: 'average' } }, threshold: { min: 0, max: 1, step: 0.01 } } } }, body: { choice: { options: { 'A very long selection label that should never change the control height': 'long' } } } },
        resources: { mic: { volume: { min: 0, max: 100, step: 1 } } },
      },
    },
    settings,
  );
  pane.init();
  const changes: Array<{
    path: string;
    value: unknown;
    previousGroup?: { path: string; value: unknown };
  }> = [];
  pane.events.on('settingsChanged', (change) => changes.push(change));
  let applyCalls = 0;
  const source = {
    getSettings: () => settings,
    getPaths: () => new SketchPaths(globalPaths).merge(pane.options),
    applySettings: async (next: Record<string, unknown>) => {
      applyCalls++;
      const paths = changedSettingsPaths(settings, next);
      replaceSettings(settings, next);
      pane.refresh();
      for (const path of paths)
        pane.events.emit('settingsChanged', { path, value: _.get(settings, path), last: true });
    },
  };
  const dialogs = createSketchDialogs(source);
  pane.events.on('settingsChanged', () => dialogs.rebuild());
  const outside = document.querySelector<HTMLButtonElement>('#outside');
  outside.focus();
  dialogs.open('settings');
  dialogs.open('plugins');
  dialogs.open('resources');
  dialogs.open('settings');
  const sections = () => [...document.querySelectorAll<HTMLElement>('.igra-dialog')];
  const section = (kind: string) =>
    document.querySelector<HTMLElement>(`.igra-dialog-host-${kind} .igra-dialog`);
  const paths = (kind: string) =>
    [...section(kind).querySelectorAll<HTMLElement>('.igra-dialog-field[data-path]')].map(
      (element) => element.dataset.path,
    );
  const input = (kind: string, path: string) =>
    section(kind).querySelector<HTMLInputElement>(`[data-path="${path}"] input`);
  const edit = (element: HTMLInputElement, value: string) => {
    element.value = value;
    element.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const openSelect = async (label: string) => {
    const trigger = document.querySelector<HTMLElement>(`[role="combobox"][aria-label="${label}"]`);
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));
  };
  const choose = async (label: string, text: string) => {
    await openSelect(label);
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
      .find((item) => item.textContent.replace('✓', '').trim() === text);
    if (!option) throw new Error(`Missing ${label} option: ${text}`);
    option.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
    await new Promise((resolve) => setTimeout(resolve, 50));
  };
  const apply = async (kind: string) => {
    [...section(kind).querySelectorAll<HTMLButtonElement>('.igra-dialog-actions button')]
      .find((button) => button.textContent === 'Apply').click();
    await nextTick();
  };
  const selectTab = async (kind: string, label: string) => {
    const tab = [...section(kind).querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (item) => item.textContent === label,
    );
    if (!tab) throw new Error(`Missing ${kind} tab: ${label}`);
    tab.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));
  };
  check(sections().length === 3, 'three independent dialogs; opening is idempotent');
  check([...section('settings').querySelectorAll('.igra-dialog-actions button')].map((button) => button.textContent).join(',') === 'Cancel,OK,Apply', 'footer actions have the requested order');
  check(applyCalls === 0, 'opening dialogs has no apply side effects');
  check(
    ['name', 'animate', 'svg', 'background'].every((name) =>
        paths('settings').includes(name),
      ) &&
      !paths('settings').includes('gl') &&
      !paths('settings').includes('seed') &&
      !paths('settings').includes('vertical') &&
      !paths('settings').includes('speed') &&
      !paths('settings').includes('ignored') &&
      !paths('settings').includes('plugins.audio.gain') &&
      !paths('settings').includes('resources.mic.level'),
    'settings includes built-in roots, excludes extension roots and honors ignored paths',
  );
  check(
    !section('settings').querySelector('.tp-dfwv'),
    'dialogs use native controls, not Tweakpane',
  );
  check(paths('settings').slice(0, 2).join(',') === 'name,background', 'background follows name');
  const swatch = section('settings').querySelector<HTMLButtonElement>('.igra-color-swatch');
  check(!!swatch && !section('settings').querySelector('input[type="color"]'), 'background uses the themed picker instead of the native color dialog');
  check(parseFloat(getComputedStyle(swatch).paddingLeft) === 2 &&
    swatch.querySelector('span').getBoundingClientRect().width >= 28,
    'color swatch fills its frame with minimal padding');
  swatch.click();
  for (let attempt = 0; attempt < 40 && !document.querySelector('.igra-color-plane'); attempt++)
    await new Promise((resolve) => setTimeout(resolve, 50));
  const plane = document.querySelector<HTMLElement>('.igra-color-plane');
  check(!!plane && !!document.querySelector('[aria-label="Hue"]'), 'color popover exposes saturation, brightness and hue');
  check(getComputedStyle(document.querySelector('.igra-color-popover')).backgroundColor ===
    getComputedStyle(section('settings')).backgroundColor &&
    !!document.querySelector('.igra-color-header') && !!document.querySelector('.igra-color-footer'),
    'color picker uses the dialog surface and separated header and footer');
  plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  await nextTick();
  check(settings.background === '#ffffff' && section('settings').querySelector<HTMLInputElement>('[data-path="background"] input').value !== '#ffffff', 'keyboard color edits update only the draft');
  plane.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(!document.querySelector('.igra-color-popover') && dialogs.isOpen('settings'), 'Escape closes the picker without closing the settings dialog');
  edit(section('settings').querySelector<HTMLInputElement>('[data-path="background"] input'), '#ffffff');
  await nextTick();
  check(section('settings').querySelector('[data-path="svg"] > span')?.textContent === 'Capture SVG', 'SVG capture has a clear label');
  input('settings', 'svg').click();
  await nextTick();
  input('settings', 'animate').click();
  await nextTick();
  check(input('settings', 'svg').disabled && !input('settings', 'svg').checked && !settings.animate && !settings.svg, 'animation disables staged SVG capture without changing live settings');
  input('settings', 'animate').click();
  await nextTick();
  check(
    [...section('settings').querySelectorAll('[role="tab"]')].map((tab) => tab.textContent).join(',') ===
      'General,Dimensions,Animation',
    'settings exposes a tab for each settings category',
  );
  await selectTab('settings', 'Animation');
  check(paths('settings').includes('animation.fps') && !paths('settings').includes('name'), 'animation tab shows only its controls');
  check(!!section('settings').querySelector('[data-path="animation.timeScale"] [role="slider"]'), 'time scale uses its binding range for a slider');
  check(
    ![...section('settings').querySelectorAll('[role="tab"]')].some((tab) => tab.textContent === 'Export'),
    'export controls are absent from general settings',
  );
  await selectTab('settings', 'Dimensions');
  check(paths('settings').includes('dimensions.width') && !section('settings').querySelector('legend'), 'canvas controls appear without a redundant group');
  check(!!section('settings').querySelector('[data-path="dimensions.pixelsPerInch"] [role="slider"]') && !!section('settings').querySelector('[data-path="dimensions.bleed"] [role="slider"]'), 'resolution and bleed use sliders');
  const fullscreen = section('settings').querySelector<HTMLInputElement>('.igra-dimensions-fullscreen input');
  fullscreen.click();
  await nextTick();
  check(!input('settings', 'dimensions.width') && !section('settings').querySelector('[aria-label="Page size"]') &&
    !input('settings', 'dimensions.bleed').disabled && !input('settings', 'dimensions.pixelsPerInch').disabled &&
    !!section('settings').querySelector('[aria-label="Units"]'), 'full screen hides size controls but keeps units, bleed, and resolution available');
  await choose('Units', 'Centimeters (cm)');
  check(settings.dimensions.units === 'mm' && Number(input('settings', 'dimensions.bleed').value) === 0.2, 'fullscreen units and bleed conversion remain staged');
  fullscreen.click();
  await nextTick();
  check(Number(input('settings', 'dimensions.width').value) === 0.05 && Number(input('settings', 'dimensions.height').value) === 0.1, 'saved dimensions convert with units while fullscreen');
  fullscreen.click();
  await nextTick();
  await choose('Units', 'Millimeters (mm)');
  check(!input('settings', 'dimensions.pixelRatio').matches(':disabled') && !input('settings', 'dimensions.scaleToView').matches(':disabled'), 'display scaling stays enabled in full screen');
  input('settings', 'dimensions.scaleToView').click();
  await nextTick();
  check(settings.dimensions.scaleToView && applyCalls === 0, 'full screen scaling changes remain staged');
  input('settings', 'dimensions.scaleToView').click();
  check(settings.dimensions.width === 0.5 && settings.dimensions.height === 1, 'full screen selection remains staged');
  fullscreen.click();
  await nextTick();
  check(Number(input('settings', 'dimensions.width').value) === 0.5 && Number(input('settings', 'dimensions.height').value) === 1, 'leaving full screen restores the draft size');
  await openSelect('Units');
  check([...document.querySelectorAll('[role="option"]')].some((option) => option.textContent.includes('Centimeters (cm)')), 'units show descriptive labels');
  document.querySelector<HTMLElement>('[role="listbox"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await nextTick();
  check(parseFloat(getComputedStyle(section('settings').querySelectorAll('.igra-dimensions-section')[1]).borderTopWidth) > 0, 'dimension groups have visible separators');
  check(
    getComputedStyle(input('settings', 'dimensions.width')).appearance === 'textfield' &&
      !!section('settings').querySelector('.igra-select-trigger'),
    'number spinners are hidden and dropdowns use custom triggers',
  );
  check(
    getComputedStyle(input('plugins', 'plugins.audio.enabled')).appearance === 'none' &&
      getComputedStyle(input('plugins', 'plugins.audio.enabled'), '::after').content !== 'none',
    'boolean controls use a styled switch while retaining checkbox semantics',
  );
  check(
    paths('plugins').includes('plugins.audio.gain') &&
      !paths('plugins').includes('resources.mic.level'),
    'plugin section',
  );
  check(section('plugins').querySelectorAll('[role="tab"]').length === 2 && !section('plugins').querySelector('legend')?.textContent.includes('Plugins'), 'plugin tabs omit redundant root group');
  check(paths('plugins').slice(0, 3).join(',') === 'plugins.audio.enabled,plugins.audio.resource,plugins.audio.gain', 'plugin resource immediately follows enable');
  check(['frequency', 'waveform', 'bpm'].map((name) => section('plugins').querySelector(`[data-path="plugins.audio.${name}"] > span`)?.textContent).join(',') === 'Analyze frequency,Analyze waveform,Analyze BPM' &&
    section('plugins').querySelector('[data-path="plugins.audio.url"] > span')?.textContent === 'URL', 'audio labels follow binding metadata and acronyms remain capitalized');
  const advanced = section('plugins').querySelector<HTMLDetailsElement>('.igra-dialog-group');
  check(!advanced.open && advanced.querySelector('summary').textContent === 'Advanced', 'control groups are collapsed by default');
  advanced.open = true;
  const volume = advanced.querySelector<HTMLDetailsElement>('.igra-dialog-group');
  check(!volume.open && getComputedStyle(volume.querySelector('summary'), '::after').content === '"+"', 'nested groups show the closed indicator inside an open group');
  volume.open = true;
  await openSelect('Algorithm');
  check(!!volume.querySelector('[data-path="plugins.audio.advanced.volume.threshold"] [role="slider"]') &&
    [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent.replace('✓', '').trim()).join(',') === 'Amplitude,Average', 'binding metadata supplies sliders and capitalized options');
  document.querySelector<HTMLElement>('[role="listbox"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await nextTick();
  check(section('resources').querySelectorAll('[role="tab"]').length === 2, 'resource tabs represent each resource');
  check(paths('resources').join(',') === 'resources.mic.enable,resources.mic.autoStart,resources.mic.source,resources.mic.url,resources.mic.device,resources.mic.volume,resources.mic.mute,resources.mic.loop,resources.mic.shuffle,resources.mic.level', 'resource controls follow the requested order');
  check(!!section('resources').querySelector('.igra-volume-mute [data-path="resources.mic.volume"]') && !!section('resources').querySelector('.igra-volume-mute [data-path="resources.mic.mute"]'), 'volume and mute share a row');
  check(parseFloat(getComputedStyle(section('resources').querySelectorAll('.igra-control-section')[1]).borderTopWidth) > 0, 'resource groups have visible separators');
  check(section('plugins').querySelector('[data-path="plugins.audio.interval"] [role="slider"]'), 'bounded interval has slider');
  check(section('resources').querySelector('[data-path="resources.mic.volume"] [role="slider"]'), 'volume has slider');
  const volumeSlider = section('resources').querySelector<HTMLElement>('[data-path="resources.mic.volume"] [role="slider"]');
  volumeSlider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await nextTick();
  check(settings.resources.mic.volume === 50 && section('resources').querySelector('[data-path="resources.mic.volume"] [role="slider"]') === volumeSlider, 'slider edits stay staged without replacing the focused control');
  await apply('resources');
  check(settings.resources.mic.volume === 51, 'Apply commits slider edits');
  const beforeDrag = section('plugins').getBoundingClientRect();
  const header = section('plugins').querySelector<HTMLElement>('.igra-dialog-header');
  header.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 31, clientX: 100, clientY: 100 }));
  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 31, clientX: 180, clientY: 140 }));
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31 }));
  await nextTick();
  const afterDrag = section('plugins').getBoundingClientRect();
  check(Math.abs(afterDrag.left - beforeDrag.left - 80) < 1 && Math.abs(afterDrag.top - beforeDrag.top - 40) < 1, 'dialog title bar moves the dialog');
  check(
    paths('resources').includes('resources.mic.level') &&
      !paths('resources').includes('plugins.audio.gain'),
    'resource section',
  );
  check(!section('settings').hasAttribute('aria-modal'), 'dialogs are non-modal');
  let outsideClicks = 0;
  outside.addEventListener('click', () => outsideClicks++);
  outside.click();
  check(outsideClicks === 1, 'outside interaction remains enabled');
  edit(input('settings', 'dimensions.width'), '1.25');
  check(settings.dimensions.width === 0.5, 'settings edits remain staged');
  await apply('settings');
  check(
    settings.dimensions.width === 1.25 && changes.at(-1)?.path === 'dimensions.width',
    'Apply emits settings change',
  );
  const oldSpeed = [...pane.main.element.querySelectorAll('.tp-lblv')]
    .find((element) => element.querySelector('.tp-lblv_l')?.textContent === 'width')
    .querySelector<HTMLInputElement>('input');
  check(Number(oldSpeed.value) === 1.25, 'dialog edits refresh the existing pane');
  edit(input('settings', 'dimensions.width'), '600');
  await nextTick();
  check(settings.dimensions.width === 1.25 && !!section('settings').querySelector('[role="alert"]'), 'binding range validation rejects invalid numbers');
  await apply('settings');
  check(settings.dimensions.width === 1.25 && !!section('settings').querySelector('[role="alert"]'), 'invalid input blocks Apply until corrected');
  edit(input('plugins', 'plugins.audio.gain'), '0.8');
  check(settings.plugins.audio.gain === 0.5, 'plugin edits do not affect live settings before Apply');
  await apply('plugins');
  check(
    Math.abs(settings.plugins.audio.gain - 0.8) < 0.001 &&
      changes.at(-1)?.path === 'plugins.audio.gain',
    'plugin edit emits full path',
  );
  edit(input('resources', 'resources.mic.level'), '0.75');
  check(settings.resources.mic.level === 0.25, 'resource edits do not affect live settings before Apply');
  await apply('resources');
  check(
    settings.resources.mic.level === 0.75 && changes.at(-1)?.path === 'resources.mic.level',
    'resource edit emits full path',
  );
  await selectTab('resources', 'Camera');
  check(paths('resources').includes('resources.camera.mute') && !section('resources').querySelector('.igra-volume-mute'), 'resource controls remain visible without a volume field');
  await selectTab('resources', 'Mic');
  const bodyTab = [...section('plugins').querySelectorAll<HTMLElement>('[role="tab"]')].find((item) => item.textContent === 'Body');
  bodyTab.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(paths('plugins').includes('plugins.body.active'), 'switching plugin tabs exposes selected controls');
  const longSelect = section('plugins').querySelector<HTMLElement>('[aria-label="Choice"]');
  const longValue = longSelect.querySelector<HTMLElement>('.igra-select-value');
  check(Math.abs(longSelect.getBoundingClientRect().height - 36) < 1 &&
    longValue.scrollWidth > longValue.clientWidth && getComputedStyle(longValue).textOverflow === 'ellipsis',
    'long dropdown selections stay single-line without changing control height');
  dialogs.rebuild();
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(paths('plugins').includes('plugins.body.active'), 'selected tab survives rebuild');
  check(paths('settings').includes('dimensions.width'), 'settings tab survives rebuild');
  check(Math.abs(section('plugins').getBoundingClientRect().left - afterDrag.left) < 1, 'dialog position survives rebuild');
  [...section('plugins').querySelectorAll<HTMLElement>('[role="tab"]')].find((item) => item.textContent === 'Audio').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  settings.dimensions.width = 1.5;
  pane.events.emit('settingsChanged', { path: 'dimensions.width', value: 1.5, last: true });
  await nextTick();
  check(
    Number(input('settings', 'dimensions.width').value) === 1.5,
    'external events refresh controls',
  );
  await choose('Page size', 'A0');
  await nextTick();
  check(
    settings.dimensions.width === 1.5 &&
      section('settings').querySelector('[role="alert"]')?.textContent.includes('allowed range'),
    'page sizes respect binding ranges',
  );
  await choose('Page size', 'A4');
  await nextTick();
  await apply('settings');
  check(
    settings.dimensions.width === 210 && settings.dimensions.height === 297,
    'A4 uses portrait millimeters',
  );
  await nextTick();
  await choose('Units', 'Inches (in)');
  await nextTick();
  await apply('settings');
  check(
    Math.abs(settings.dimensions.width - 8.2677) < 0.0001 &&
      Math.abs(settings.dimensions.bleed - 0.0787) < 0.0001,
    'unit conversion preserves dimensions and bleed',
  );
  await nextTick();
  await choose('Orientation', 'Landscape');
  await nextTick();
  await apply('settings');
  check(settings.dimensions.width > settings.dimensions.height, 'orientation swaps dimensions');
  await nextTick();
  check(
    section('settings').getAttribute('aria-labelledby') !==
      section('plugins').getAttribute('aria-labelledby'),
    'dialog accessible titles have unique IDs',
  );
  settings.plugins.audio = { ...settings.plugins.audio, gain: 0.2, enabled: false, interval: 50 };
  dialogs.rebuild();
  await nextTick();
  edit(input('plugins', 'plugins.audio.gain'), '0.4');
  await apply('plugins');
  check(Math.abs(settings.plugins.audio.gain - 0.4) < 0.001, 'rebuild binds replacement objects');
  edit(input('plugins', 'plugins.audio.gain'), '0.6');
  await nextTick();
  settings.plugins.audio.gain = 0.7;
  pane.events.emit('settingsChanged', { path: 'plugins.audio.gain', value: 0.7, last: true });
  await nextTick();
  await apply('plugins');
  check(settings.plugins.audio.gain === 0.7 && !!section('plugins').querySelector('[role="alert"]'), 'conflicting external edits are not overwritten');
  edit(input('resources', 'resources.mic.level'), '0.9');
  await nextTick();
  section('resources').querySelector<HTMLButtonElement>('button').focus();
  section('resources').dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  check(
    !dialogs.isOpen('resources') && dialogs.isOpen('plugins') && settings.resources.mic.level === 0.75,
    'Escape closes focused dialog and discards its draft',
  );
  section('settings').querySelector<HTMLButtonElement>('button').focus();
  section('settings').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  check(
    !dialogs.isOpen('settings') && dialogs.isOpen('plugins'),
    'Escape closes the focused dialog after reordering',
  );
  dialogs.dispose();
  check(sections().length === 0, 'dispose removes all dialogs');
  check(pane.events.listenerCount('settingsChanged') === 2, 'dialogs do not add pane listeners');
  let releaseApply: () => void;
  const pendingApply = new Promise<void>((resolve) => { releaseApply = resolve; });
  const transactional = createSketchDialogs({
    getSettings: () => settings,
    getPaths: () => new SketchPaths(globalPaths),
    applySettings: async (next) => {
      await pendingApply;
      replaceSettings(settings, next);
    },
  });
  transactional.open('settings');
  edit(section('settings').querySelector<HTMLInputElement>('[data-path="background"] input[type="text"]'), '#123456');
  await nextTick();
  [...section('settings').querySelectorAll<HTMLButtonElement>('.igra-dialog-actions button')]
    .find((button) => button.textContent === 'OK').click();
  await nextTick();
  check(settings.background === '#ffffff' && section('settings').querySelector('.igra-dialog-content').hasAttribute('inert'), 'pending apply keeps live values and locks draft controls');
  releaseApply();
  await new Promise((resolve) => setTimeout(resolve, 0));
  check(settings.background === '#123456' && !transactional.isOpen('settings'), 'OK commits and closes after asynchronous apply');
  transactional.open('settings');
  edit(section('settings').querySelector<HTMLInputElement>('[data-path="background"] input[type="text"]'), '#654321');
  await nextTick();
  [...section('settings').querySelectorAll<HTMLButtonElement>('.igra-dialog-actions button')]
    .find((button) => button.textContent === 'Cancel').click();
  check(settings.background === '#123456' && !transactional.isOpen('settings'), 'Cancel discards staged changes');
  transactional.open('settings');
  await selectTab('settings', 'Dimensions');
  section('settings').querySelector<HTMLInputElement>('.igra-dimensions-fullscreen input').click();
  await nextTick();
  input('settings', 'dimensions.scaleToView').click();
  await nextTick();
  check(settings.dimensions.width > 0 && settings.dimensions.scaleToView, 'standalone source stays unchanged until fullscreen scaling is applied');
  await apply('settings');
  check(settings.dimensions.width === 0 && !settings.dimensions.scaleToView && transactional.isOpen('settings'), 'Apply commits fullscreen and scaling while keeping the standalone dialog open');
  transactional.dispose();
  outside.focus();
  const emptyDialogs = createSketchDialogs({
    getSettings: () => ({ speed: 1 }),
    getPaths: () => new SketchPaths({}),
    applySettings: async () => { throw new Error('Unexpected apply'); },
  });
  emptyDialogs.open('plugins');
  await nextTick();
  check(
    section('plugins').textContent.includes('No plugins controls available.'),
    'empty section is explained',
  );
  emptyDialogs.close('plugins');
  check(document.activeElement === outside, 'close restores prior focus');
  emptyDialogs.dispose();
  const invalidDialogs = createSketchDialogs({
    getSettings: () => ({ dimensions: { width: 1 } }),
    getPaths: () => new SketchPaths({ bindings: { dimensions: { width: { step: 0 } } } }),
    applySettings: async () => { throw new Error('Unexpected apply'); },
  });
  let failed = false;
  try {
    invalidDialogs.open('settings');
  } catch {
    failed = true;
  }
  check(failed && sections().length === 0, 'binding failures propagate and clean up');
  invalidDialogs.dispose();
  const actions = createActionDialogs();
  const first = actions.request({
    title: 'Choose format',
    message: 'Select a format.',
    input: { label: 'Format', value: 'webm', choices: ['webm', 'mp4'] },
  });
  const second = actions.request({ title: 'Confirm', message: 'Continue?' });
  await nextTick();
  const actionDialog = () => document.querySelector<HTMLElement>('.igra-action-dialog');
  check(
    actionDialog()?.getAttribute('role') === 'dialog',
    'action dialog has accessible dialog semantics',
  );
  check(!!actionDialog().querySelector('.igra-select-trigger'), 'action dialog selects share custom control styling');
  await choose('Format', 'mp4');
  await nextTick();
  actionDialog().querySelector<HTMLButtonElement>('button[type="submit"]').click();
  check((await first) === 'mp4', 'action dialog returns selected value');
  await nextTick();
  check(
    actionDialog()?.querySelector('h2')?.textContent === 'Confirm',
    'action dialogs are queued',
  );
  actionDialog().querySelector<HTMLButtonElement>('button[type="button"]').click();
  check((await second) === null, 'cancel resolves the pending action without applying it');
  const escaped = actions.request({ title: 'Escape', message: 'Cancel with Escape.' });
  await nextTick();
  actionDialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  check((await escaped) === null, 'Escape cancels an action dialog');
  const disposedAction = actions.request({ title: 'Pending', message: 'Pending action' });
  const queuedAction = actions.request({ title: 'Queued', message: 'Queued action' });
  actions.dispose();
  check(
    (await disposedAction) === null && (await queuedAction) === null && !actionDialog(),
    'disposing cancels active and queued dialogs',
  );
  await pane.dispose();
  return passed;
}

Object.assign(window, { runDialogTests });
