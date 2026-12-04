import { Pane } from 'tweakpane';
import { autoBind } from '../src/runtime/sketchpane/SketchPane.autoBind.js';
import type { SketchPaneOptions } from '../src/runtime/sketchpane/SketchPane.options.js';
import type { BindingApi } from '@tweakpane/core';
import type { SketchSettingsChange } from '../src/types/sketch/SketchSettingsChange.js';

const results: { name: string; error?: string }[] = [];
let currentPane: Pane;

function disposePane() {
  if (!currentPane) return;
  currentPane.dispose();
  currentPane = undefined;
}

function assert(condition: unknown, message = 'Assertion failed'): asserts condition {
  if (!condition) throw new Error(message);
}

function equal(actual: unknown, expected: unknown) {
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`,
  );
}

function test(name: string, run: () => void) {
  try {
    run();
    results.push({ name });
  } catch (error) {
    results.push({ name, error: error instanceof Error ? error.stack : String(error) });
  } finally {
    disposePane();
  }
}

function bind(
  settings: Record<string, unknown>,
  options: SketchPaneOptions = {},
  exclude?: string[],
  subPane?: string,
) {
  currentPane = new Pane();
  const changes: SketchSettingsChange<Record<string, unknown>>[] = [];
  const map = autoBind(
    currentPane,
    settings,
    options,
    (change) => changes.push(change),
    exclude,
    subPane,
  );
  return { map, changes };
}

function edit(binding: BindingApi, text: string, index = 0) {
  const input = binding.element.querySelectorAll('input')[index];
  assert(input, 'Missing control input');
  input.value = text;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

test('empty, ignored, and nested empty branches create no controls', () => {
  const { map } = bind(
    { empty: {}, nested: { empty: [] }, ignored: { n: 1 }, nil: null },
    { ignore: ['ignored'] },
  );
  equal(Object.keys(map), []);
  equal(currentPane.children.length, 0);
});

test('fully excluded roots are safe', () => {
  const { map } = bind({ a: { x: 1 }, b: 2 }, {}, ['*']);
  equal(Object.keys(map), []);
});

test('creation and refresh never normalize or clamp model values', () => {
  const settings = { speed: -12.345, tiny: 1e-20, background: 'red' };
  const before = JSON.stringify(settings);
  const { changes } = bind(settings, { bindings: { speed: { min: 0, max: 1, step: 0.1 } } });
  equal(JSON.stringify(settings), before);
  currentPane.refresh();
  equal(JSON.stringify(settings), before);
  settings.speed = -6.789;
  currentPane.refresh();
  equal(settings.speed, -6.789);
  equal(changes, []);
});

test('unbounded numeric controls support negative values and fractional name hints', () => {
  const settings = { speed: 1, count: -2 };
  const { map, changes } = bind(settings);
  edit(map.speed, '-0.25');
  assert(Math.abs(settings.speed + 0.25) < 1e-14);
  edit(map.count, '-100000');
  equal(settings.count, -100000);
  equal(
    changes.map(({ path }) => path),
    ['speed', 'count'],
  );
});

test('tiny values remain visible and editable', () => {
  const settings = { tiny: 1e-20 };
  const { map } = bind(settings);
  const input = map.tiny.element.querySelector('input');
  assert(Number(input.value) !== 0, 'Tiny value displayed as zero');
  edit(map.tiny, '2e-20');
  equal(settings.tiny, 2e-20);
});

test('explicit step and formatter override inference', () => {
  const settings = { speed: 1 };
  const { map } = bind(settings, {
    bindings: { speed: { step: 0.25, format: (v: number) => v.toFixed(4) } },
  });
  equal(map.speed.element.querySelector('input').value, '1.0000');
  edit(map.speed, '1.25');
  equal(settings.speed, 1.25);
});

test('sketch metadata overrides global wildcard defaults', () => {
  const settings = { opacity: 1 };
  const { map } = bind(settings, { bindings: { opacity: { min: -2, max: 4, step: 0.25 } } });
  edit(map.opacity, '3');
  equal(settings.opacity, 3);
});

test('native vectors preserve identity and emit component paths', () => {
  const offset = { x: 1, y: 2 };
  const settings = { offset };
  const { map, changes } = bind(settings);
  equal(Object.keys(map), ['offset']);
  currentPane.refresh();
  assert(settings.offset === offset, 'Vector identity changed');
  edit(map.offset, '1.25');
  equal(offset.x, 1.25);
  equal(
    changes.map(({ path }) => path),
    ['offset.x'],
  );
});

test('vector axis metadata overrides numeric inference', () => {
  const settings = { offset: { x: 1, y: 2 } };
  const { map } = bind(settings, { bindings: { offset: { x: { step: 0.25 }, y: { step: 0.5 } } } });
  edit(map.offset, '1.5');
  equal(settings.offset.x, 1.5);
  edit(map.offset, '2.5', 1);
  equal(settings.offset.y, 2.5);
});

test('native RGB/RGBA colors preserve representation and identity on refresh', () => {
  const tint = { r: 0.125, g: 0.25, b: 0.5, a: 0.8 };
  const rgb = { r: 255, g: 0, b: 128 };
  const settings = { tint, rgb, hex: '#ff00aa', named: 'white' };
  const before = JSON.stringify(settings);
  const { map, changes } = bind(settings);
  equal(Object.keys(map), ['tint', 'rgb', 'hex', 'named']);
  currentPane.refresh();
  equal(JSON.stringify(settings), before);
  assert(settings.tint === tint && settings.rgb === rgb);
  equal(changes, []);
});

test('objects with extra fields remain folders', () => {
  const { map } = bind({ position: { x: 1, y: 2, enabled: true } });
  equal(Object.keys(map), ['position.x', 'position.y', 'position.enabled']);
});

test('component exclusions prevent native controls from exposing ignored axes', () => {
  const { map } = bind({ offset: { x: 1, y: 2 } }, { ignore: ['offset.x'] });
  equal(Object.keys(map), ['offset.y']);
});

test('sparse and nested arrays retain indexed paths without exposing holes', () => {
  const levels: unknown[] = [];
  levels[0] = 1;
  levels[2] = null;
  levels[3] = { speed: 0.5 };
  const { map } = bind({ levels });
  equal(Object.keys(map), ['levels.0', 'levels.3.speed']);
  edit(map['levels.0'], '5');
  equal(levels[0], 5);
  assert(!(1 in levels), 'Sparse hole was materialized');
});

test('subpane wildcard includes and main-pane exclusions are segment-aware', () => {
  const settings = { foo: { value: 1 }, foobar: { value: 2 }, other: 3 };
  const options = { subPanes: { detail: { include: ['foo.*'] } } };
  const { map } = bind(settings, options, undefined, 'detail');
  equal(Object.keys(map), ['foo.value']);
  disposePane();
  const main = bind(settings, options, ['foo.*']);
  equal(Object.keys(main.map), ['other', 'foobar.value']);
});

test('unsupported and cyclic values report paths while valid siblings remain usable', () => {
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (message: string) => warnings.push(message);
  try {
    const settings: Record<string, unknown> = {
      valid: 1,
      nan: NaN,
      infinity: Infinity,
      date: new Date(),
      fn: () => {},
    };
    settings.self = settings;
    const { map } = bind(settings);
    equal(Object.keys(map), ['valid']);
    for (const path of ['nan', 'infinity', 'date', 'fn', 'self']) {
      assert(
        warnings.some((warning) => warning.includes(`"${path}"`)),
        `Missing diagnostic for ${path}`,
      );
    }
  } finally {
    console.warn = originalWarn;
  }
});

test('aliases are not mistaken for cycles', () => {
  const shared = { value: 1 };
  const { map } = bind({ left: shared, right: shared });
  equal(Object.keys(map), ['left.value', 'right.value']);
});

test('invalid explicit numeric parameters fail with the settings path', () => {
  for (const params of [{ step: 0 }, { min: 2, max: 1 }, { step: NaN }]) {
    let thrown: unknown;
    try {
      bind({ speed: 1 }, { bindings: { speed: params } });
    } catch (error) {
      thrown = error;
    } finally {
      disposePane();
    }
    assert(thrown instanceof Error && thrown.message.includes('"speed"'));
  }
});

test('explicit text views prevent named colors from becoming color controls', () => {
  const settings = { label: 'white', numeric: '0.125' };
  const { map } = bind(settings, { bindings: { label: { view: 'text' } } });
  edit(map.label, 'red');
  equal(settings.label, 'red');
  edit(map.numeric, '0.25');
  equal(settings.numeric, '0.25');
});

test('numeric color views take precedence over numeric inference', () => {
  const settings = { tint: 0xff0055 };
  const { map } = bind(settings, { bindings: { tint: { view: 'color' } } });
  currentPane.refresh();
  equal(settings.tint, 0xff0055);
  assert(map.tint.element.querySelector('button'), 'Missing native color picker');
});

test('parent numeric metadata inherits into unlisted children and respects branch boundaries', () => {
  const settings = { group: { speed: 1, signed: { speed: -1 } } };
  const { map } = bind(settings, {
    bindings: { group: { step: 0.25, signed: { preventInherit: true } } },
  });
  edit(map['group.speed'], '1.5');
  equal(settings.group.speed, 1.5);
  edit(map['group.signed.speed'], '-1.25');
  assert(Math.abs(settings.group.signed.speed + 1.25) < 1e-14);
});

test('per-component presentation metadata keeps scalar controls instead of losing options', () => {
  const { map } = bind(
    { offset: { x: 1, y: 2 } },
    {
      bindings: { offset: { x: { disabled: true } } },
    },
  );
  equal(Object.keys(map), ['offset.x', 'offset.y']);
  assert(map['offset.x'].disabled);
  assert(!map['offset.y'].disabled);
});

test('per-channel color constraints keep editable scalar controls', () => {
  const { map } = bind(
    { tint: { r: 128, g: 64, b: 0 } },
    {
      bindings: { tint: { r: { min: 10, max: 200 } } },
    },
  );
  equal(Object.keys(map), ['tint.r', 'tint.g', 'tint.b']);
});

test('readonly values monitor the live model without changing it', () => {
  const settings = { speed: -1.234 };
  const { map, changes } = bind(settings, {
    bindings: { speed: { readonly: true, min: 0, max: 1 } },
  });
  settings.speed = -4.567;
  currentPane.refresh();
  equal(settings.speed, -4.567);
  equal(changes, []);
  assert(map.speed);
});

test('equation textareas remain editable and report their settings path', () => {
  const settings = { equations: 'x + 1' };
  const { map, changes } = bind(settings);
  const textarea = map.equations.element.querySelector('textarea');
  assert(textarea && !textarea.readOnly, 'Missing editable equation textarea');
  textarea.value = 'x + 2';
  textarea.dispatchEvent(new Event('change', { bubbles: true }));
  equal(settings.equations, 'x + 2');
  equal(
    changes.map(({ path }) => path),
    ['equations'],
  );
});

test('explicit numeric lists remain list controls and commit numeric values', () => {
  const settings = { quality: 1 };
  const { map } = bind(settings, {
    bindings: { quality: { options: { low: 1, high: 2 } } },
  });
  const select = map.quality.element.querySelector('select');
  assert(select, 'Missing list control');
  select.selectedIndex = 1;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  equal(settings.quality, 2);
});

test('structured selections preserve the model and allow selecting a string option', () => {
  const playlist = { first: '/first.mp3', nested: { second: '/second.mp3' } };
  const settings = { url: playlist as object | string };
  const { map, changes } = bind(settings, {
    bindings: { url: { options: { first: '/first.mp3', second: '/second.mp3' } } },
  });
  const select = map.url.element.querySelector('select');
  assert(select, 'Missing list control');
  assert(settings.url === playlist, 'Playlist changed during binding');
  currentPane.refresh();
  assert(settings.url === playlist, 'Playlist changed during refresh');
  equal(changes, []);
  select.selectedIndex = 2;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  equal(settings.url, '/second.mp3');
  equal(changes.map(({ path }) => path), ['url']);
  select.selectedIndex = 0;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  assert(settings.url === playlist, 'Playlist selection was not restored');
  equal(changes.map(({ path }) => path), ['url', 'url']);
});

test('very large and subnormal numbers retain usable keyboard steps', () => {
  const settings = { huge: 1e20, tiny: Number.MIN_VALUE };
  const { map } = bind(settings);
  for (const key of ['huge', 'tiny']) {
    const input = map[key].element.querySelector('input');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }));
  }
  assert(settings.huge > 1e20 && Number.isFinite(settings.huge));
  equal(settings.tiny, Number.MIN_VALUE * 2);
});

test('constraint overflow cannot write a non-finite edit into settings', () => {
  const errors: string[] = [];
  const originalError = console.error;
  console.error = (message: string) => errors.push(message);
  try {
    const settings = { tiny: Number.MIN_VALUE };
    const { map, changes } = bind(settings);
    edit(map.tiny, '1');
    equal(settings.tiny, Number.MIN_VALUE);
    equal(changes, []);
    assert(errors.some((message) => message.includes('"tiny"')));
  } finally {
    console.error = originalError;
  }
});

test('3D and 4D native controls retain every axis', () => {
  const { map } = bind({
    p3: { x: 1, y: 2, z: 3 },
    p4: { x: 1, y: 2, z: 3, w: 4 },
  });
  equal(Object.keys(map), ['p3', 'p4']);
  equal(map.p3.element.querySelectorAll('input').length, 3);
  equal(map.p4.element.querySelectorAll('input').length, 4);
});

test('composite color edits commit all components before notifying observers', () => {
  currentPane = new Pane();
  const tint = { r: 0, g: 0, b: 0 };
  const snapshots: (typeof tint)[] = [];
  const map = autoBind(currentPane, { tint }, {}, () => snapshots.push({ ...tint }));
  edit(map.tint, 'rgb(10, 20, 30)');
  equal(tint, { r: 10, g: 20, b: 30 });
  equal(snapshots, Array(3).fill({ r: 10, g: 20, b: 30 }));
});

document.querySelector('#results').textContent = JSON.stringify(results, null, 2);
document.documentElement.dataset.tests = results.some(({ error }) => error) ? 'failed' : 'passed';
document.title = `${results.filter(({ error }) => !error).length}/${results.length} autoBind tests passed`;
