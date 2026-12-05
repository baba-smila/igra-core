import { nextTick } from 'vue';

window.DEFAULTS = {};
window.CONFIG = {};
window.ASSETS = {};
const { sketch } = await import('../src/runtime/sketch.js');
const { Plugin } = await import('../src/internal/types/plugins/Plugin.js');
const { Resource } = await import('../src/resources/types/Resource.js');
let failPlugin = false;
class ProbeResource extends Resource {
  name = 'probe-resource';
  defaults = {};
  paths = undefined;
  async init() {}
  async createInstance() {
    return { type: ProbeResource, dispose() {} };
  }
}
class ProbePlugin extends Plugin {
  name = 'probe';
  defaults = {};
  paths = undefined;
  resourceType = ProbeResource;
  async init() {}
  async createInstance() {
    if (failPlugin) throw new Error('Probe plugin initialization failed');
    return { dispose() {} };
  }
}
const life = sketch(
  {
    name: 'Diagnostics / render study',
    animate: true,
    seed: 'diagnostics',
    dimensions: { width: 960, height: 640 },
    animation: { duration: 0.25, loop: true },
    background: '#111216',
    plugins: { disabled: { enable: false } },
  },
  () =>
    ({ context, width, height, time }) => {
      const d2 = context.d2;
      d2.strokeStyle = '#424650';
      d2.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        d2.beginPath();
        d2.arc(width / 2, height / 2, 40 + i * 10 + Math.sin(time * 4 + i) * 4, 0, Math.PI * 2);
        d2.stroke();
      }
    },
  { boot: false, plugins: { probe: ProbePlugin, disabled: ProbePlugin } },
);
await life.execute();
export const runtime = life.context.runtime;

function open() {
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, shiftKey: true, bubbles: true }),
  );
}

export async function runDiagnosticsTests() {
  const passed: string[] = [];
  const check = (condition: unknown, name: string) => {
    if (!condition) throw new Error(name);
    passed.push(name);
  };
  const wait = (ms = 320) => new Promise((resolve) => setTimeout(resolve, ms));
  const waitForCadence = async () => {
    const deadline = performance.now() + 5000;
    while (performance.now() < deadline) {
      if ((runtime.diagnostics.snapshot(performance.now(), undefined, true).fps ?? 0) > 0) return;
      await wait(100);
    }
    throw new Error('Timed out waiting for continuous browser draws');
  };
  const button = (label: string) => {
    const element = [
      ...document.querySelectorAll<HTMLButtonElement>('.igra-diagnostics-dialog button'),
    ].find((item) => item.textContent === label || item.getAttribute('aria-label') === label);
    if (!element) throw new Error(`Missing ${label}`);
    element.click();
  };
  const canvas = runtime.props.canvas;
  const bounds = canvas.getBoundingClientRect();
  open();
  await nextTick();
  await wait(1200);
  check(
    document.querySelectorAll('.igra-diagnostics-dialog').length === 1,
    'shortcut opens one live inspector',
  );
  check(
    runtime.diagnostics.extensions.get('plugins.probe')?.state === 'Ready' &&
      runtime.diagnostics.extensions.get('plugins.disabled')?.state === 'Disabled' &&
      runtime.diagnostics.extensions.get('resources.probe-resource')?.state === 'Ready',
    'registered plugins, disabled instances and automatic resources have explicit states',
  );
  const metrics = runtime.diagnostics.snapshot(performance.now(), undefined, true);
  check(
    metrics.totalRenders > runtime.props.frame && metrics.fps > 0,
    'actual draws and FPS survive animation loops',
  );
  check(!document.querySelector('.sketchpane [class*="fps"]'),
    'Tweakpane no longer contains an FPS graph');
  check(!!document.querySelector('#igra-statusbar .igra-fps-graph + .igra-fps-count') &&
    document.querySelectorAll('#igra-statusbar .igra-fps-trace').length > 0,
    'status bar places live measured FPS history beside its count');
  const statusHeight = document.getElementById('igra-statusbar').getBoundingClientRect().height;
  check(Math.abs(statusHeight - 34) < 0.1, 'FPS graph preserves the compact status bar height');
  check(
    canvas.getBoundingClientRect().width === bounds.width,
    'inspector does not resize the canvas',
  );
  let canvasClicks = 0;
  canvas.addEventListener('pointerdown', () => canvasClicks++, { once: true });
  canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  await nextTick();
  check(
    canvasClicks === 1 && !!document.querySelector('.igra-diagnostics-dialog'),
    'outside interaction reaches canvas without closing inspector',
  );

  button('Freeze');
  await nextTick();
  const frozenText = document.querySelector('.igra-diagnostics-metrics').textContent;
  await wait();
  check(
    document.querySelector('.igra-diagnostics-metrics').textContent === frozenText,
    'freeze holds the displayed snapshot',
  );
  check(runtime.sketchManager.props.playing, 'freeze does not pause sketch playback');
  button('Resume live');

  runtime.sketchManager.pause();
  await wait();
  check(
    document.querySelector('.igra-diagnostics-state').textContent === 'Paused',
    'paused state is explicit',
  );
  check(
    runtime.diagnostics.snapshot(performance.now(), 60, false).fps === null,
    'paused FPS is unavailable rather than zero',
  );
  const pausedGraph = [...document.querySelectorAll('.igra-fps-trace')].map((path) => path.getAttribute('d')).join();
  await wait();
  check(document.querySelector('.igra-fps').classList.contains('is-inactive') &&
    [...document.querySelectorAll('.igra-fps-trace')].map((path) => path.getAttribute('d')).join() === pausedGraph,
    'paused status graph holds its history and dims');
  runtime.sketchManager.play();
  await waitForCadence();
  check(
    runtime.diagnostics.snapshot(performance.now(), 60, true).fps > 0,
    'playback resumes cadence measurement',
  );
  runtime.sketchManager.pause();
  await runtime.restart();
  check(!runtime.sketchManager.props.playing, 'restart preserves pause state');
  check(
    runtime.diagnostics.snapshot(performance.now(), undefined, false).totalRenders < 5,
    'restart begins a new render measurement session',
  );

  failPlugin = true;
  try {
    await runtime.restartAll();
    throw new Error('Expected plugin initialization to fail');
  } catch (error) {
    check(
      error instanceof Error &&
        error.message === 'Probe plugin initialization failed' &&
        runtime.diagnostics.extensions.get('plugins.probe')?.state === 'Failed',
      'plugin initialization failures propagate and appear in diagnostics',
    );
  } finally {
    failPlugin = false;
  }
  await runtime.restartAll();
  check(
    runtime.diagnostics.extensions.get('plugins.probe')?.state === 'Ready',
    'successful reinitialization clears the failed extension state',
  );
  const originalRender = runtime.life.callbacks.render;
  runtime.life.callbacks.render = () => {
    throw new Error('<img src=x onerror=alert(1)> private-token');
  };
  try {
    runtime.sketchManager.render();
    throw new Error('Expected draw to fail');
  } catch (error) {
    check(
      error instanceof Error &&
        error.message.includes('private-token') &&
        runtime.diagnostics.errors.at(-1)?.source === 'render',
      'draw failures are captured and rethrown',
    );
  } finally {
    runtime.life.callbacks.render = originalRender;
  }
  await wait();
  const errors = [...document.querySelectorAll<HTMLDetailsElement>('.igra-diagnostics-details')].at(
    -1,
  );
  errors.open = true;
  await nextTick();
  check(
    errors.textContent.includes('private-token') && !errors.querySelector('img'),
    'error details are rendered as plain text',
  );

  const picker = Object.getOwnPropertyDescriptor(window, 'showSaveFilePicker');
  let saved: Blob | undefined;
  Object.defineProperty(window, 'showSaveFilePicker', {
    configurable: true,
    value: async () => ({
      createWritable: async () => ({
        write: async (blob: Blob) => {
          saved = blob;
        },
        close: async () => {},
      }),
    }),
  });
  try {
    button('Export JSON');
    await wait();
    check(!!saved, 'export writes a JSON report');
    const report = JSON.parse(await saved.text());
    check(
      report.format === 'igra-diagnostics' && !JSON.stringify(report).includes('private-token'),
      'default export omits raw private errors',
    );
  } finally {
    if (picker) Object.defineProperty(window, 'showSaveFilePicker', picker);
    else delete window['showSaveFilePicker'];
  }

  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        copied = text;
      },
    },
  });
  try {
    button('Copy report');
    await wait();
    check(
      JSON.parse(copied).format === 'igra-diagnostics' && !copied.includes('private-token'),
      'copy report produces privacy-safe JSON',
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('Clipboard probe denied');
        },
      },
    });
    button('Copy report');
    await wait();
    check(
      document
        .querySelector('.igra-diagnostics-feedback')
        .textContent.includes('Clipboard probe denied') &&
        document
          .querySelector('.igra-notifications')
          .textContent.includes('Clipboard probe denied'),
      'clipboard failures are surfaced in the inspector and notifications',
    );
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else delete navigator['clipboard'];
  }

  window.dispatchEvent(new ErrorEvent('error', { error: new Error('Browser error probe') }));
  check(
    runtime.diagnostics.errors.at(-1)?.message === 'Browser error probe',
    'mounted UI captures browser errors',
  );
  button('Reset metrics');
  await nextTick();
  check(
    runtime.diagnostics.snapshot(performance.now(), undefined, false).totalRenders === 0,
    'reset clears metrics without restarting sketch',
  );
  button('Close Diagnostics');
  await nextTick();
  check(!document.querySelector('.igra-diagnostics-host'), 'close removes inspector host');
  open();
  await nextTick();
  check(!!document.querySelector('.igra-diagnostics-dialog'), 'inspector can reopen');
  life.context.ui.dispose();
  await nextTick();
  check(
    !document.querySelector('.igra-diagnostics-host'),
    'UI disposal removes inspector and its timer',
  );
  const now = performance.now();
  runtime.diagnostics.record(now, now + 1, true);
  runtime.diagnostics.record(now + 10, now + 11, true);
  document.dispatchEvent(new Event('visibilitychange'));
  check(
    runtime.diagnostics.snapshot(now + 11, 60, true).fps === null,
    'runtime timing boundaries still work while UI is disposed',
  );
  life.context.ui.mount();
  open();
  await nextTick();
  check(
    document.querySelectorAll('.igra-diagnostics-dialog').length === 1,
    'remount does not duplicate inspector',
  );
  return passed;
}

Object.assign(window, { diagnosticsFixture: { runtime, runDiagnosticsTests } });
