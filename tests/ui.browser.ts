import { UI } from '../src/runtime/ui/UI.js';
import { SketchPane } from '../src/runtime/sketchpane/SketchPane.js';
import { nextTick } from 'vue';
import '../assets/scss/index.scss';

const settings = { name: 'Vue shell regression', animate: true, speed: 0.5 };
const pane = new SketchPane(
  {
    bindings: { speed: { min: 0, max: 2 } },
    subPanes: { state: { include: ['animate'] } },
  },
  settings,
);
pane.init();
await pane.show();

const canvas = document.createElement('canvas');
canvas.width = 640;
canvas.height = 480;
document.body.appendChild(canvas);
const context = canvas.getContext('2d');
context.fillStyle = '#0c111a';
context.fillRect(0, 0, 640, 480);
context.strokeStyle = '#94a6da';
context.lineWidth = 2;
context.beginPath();
context.arc(320, 240, 100, 0, Math.PI * 2);
context.stroke();

const counters = { restarted: 0, exported: 0, canvasClicks: 0, changes: 0 };
canvas.addEventListener('pointerdown', () => counters.canvasClicks++);
pane.events.on('settingsChanged', () => counters.changes++);
let failRestart = false;
const runtime = {
  initialized: true,
  props: { width: canvas.width, height: canvas.height, canvas },
  pane,
  async restart() {
    if (failRestart) throw new Error('Regression restart failure');
    counters.restarted++;
  },
  exportImage() {
    counters.exported++;
  },
};

const ui = new UI({ settings, runtime });
ui.mount();
document.querySelector<HTMLElement>('.loader').style.display = 'none';

const fixture = {
  ui,
  pane,
  settings,
  runtime,
  counters,
  failRestart: () => {
    failRestart = true;
  },
  async dispose() {
    ui.dispose();
    await pane.dispose();
    canvas.remove();
  },
};

declare global {
  interface Window {
    uiFixture: typeof fixture;
  }
}

window.uiFixture = fixture;

export async function runTests() {
  const passed: string[] = [];
  function check(condition: unknown, name: string) {
    if (!condition) throw new Error(name);
    passed.push(name);
  }

  async function move(y: number, x = window.innerWidth / 2, buttons = 0) {
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, buttons }));
    await nextTick();
    for (const element of document.querySelectorAll(
      '.igra-menubar, .igra-statusbar, .sketchpane',
    )) {
      for (const animation of element.getAnimations()) animation.finish();
    }
  }
  function click(label: string) {
    const button = [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')].find(
      (element) => element.querySelector('span')?.textContent === label,
    );
    if (!button) throw new Error(`Missing ${label} action`);
    button.click();
  }

  const originalCanvas = canvas.getBoundingClientRect();
  ui.dispose();
  ui.mount();
  await nextTick();
  const menu = document.getElementById('igra-menubar');
  const status = document.getElementById('igra-statusbar');
  const [rightPane, leftPane] = pane.panes.map((item) => item.element.parentElement);
  const panesRevealed = () =>
    rightPane.getBoundingClientRect().right > window.innerWidth - 1 &&
    rightPane.getBoundingClientRect().left < window.innerWidth - 100 &&
    leftPane.getBoundingClientRect().left < 1 &&
    leftPane.getBoundingClientRect().right > 100;
  for (const element of [rightPane, leftPane]) {
    for (const animation of element.getAnimations()) animation.finish();
  }
  check(!menu.inert && !status.inert, 'both bars are shown on startup');
  check(panesRevealed(), 'both Tweakpanes appear with the startup preview');
  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 600));
  check(!menu.inert && !status.inert, 'startup preview remains visible before one second');
  await new Promise((resolve) => setTimeout(resolve, 650));
  await nextTick();
  check(menu.inert && status.inert, 'startup preview hides automatically after one second');
  for (const element of [rightPane, leftPane]) {
    for (const animation of element.getAnimations()) animation.finish();
  }
  check(
    rightPane.getBoundingClientRect().left >= window.innerWidth - 3 &&
      leftPane.getBoundingClientRect().right <= 3,
    'startup preview hides both unpinned Tweakpanes',
  );
  ui.mount();
  check(document.querySelectorAll('.igra-shell').length === 1, 'mount is idempotent');

  await move(200, window.innerWidth - 21);
  check(!rightPane.classList.contains('edge-active'), 'right pane stays closed beyond 20px');
  await move(200, window.innerWidth - 20);
  check(
    rightPane.classList.contains('edge-active') && !leftPane.classList.contains('edge-active'),
    'right screen edge reveals the main pane',
  );
  await move(200, window.innerWidth - 100);
  check(
    rightPane.classList.contains('edge-active'),
    'pane stays open while moving into its controls',
  );
  await move(200, 21);
  check(!leftPane.classList.contains('edge-active'), 'left pane stays closed beyond 20px');
  await move(200, 20);
  check(
    leftPane.classList.contains('edge-active') && !rightPane.classList.contains('edge-active'),
    'left screen edge reveals the subpane',
  );
  await move(200, window.innerWidth / 2, 1);
  check(
    leftPane.classList.contains('edge-active'),
    'dragging a control does not collapse the pane',
  );
  await move(200);
  check(
    !leftPane.classList.contains('edge-active') && !rightPane.classList.contains('edge-active'),
    'side panes close when the pointer leaves',
  );

  const menuHeight = menu.getBoundingClientRect().height;
  const statusHeight = status.getBoundingClientRect().height;
  await move(menuHeight + 1);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await nextTick();
  check(menu.inert && status.inert, 'bars stay hidden just outside the menu area');
  await move(menuHeight);
  check(!menu.inert && !status.inert, 'full menu area reveals both bars at its boundary');
  check(panesRevealed(), 'menu area reveals both Tweakpanes');
  await move(window.innerHeight - statusHeight - 1);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await nextTick();
  check(menu.inert && status.inert, 'bars hide just outside the status area');
  await move(window.innerHeight - statusHeight);
  check(!menu.inert && !status.inert, 'full status area reveals both bars at its boundary');
  check(panesRevealed(), 'status area reveals both Tweakpanes');
  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await nextTick();

  const controls = [...pane.main.element.querySelectorAll('button, input')];
  const controlStyles = () =>
    controls.map((element) => {
      const style = getComputedStyle(element);
      return [
        'font-family',
        'font-size',
        'background-color',
        'color',
        'border',
        'padding',
        'border-radius',
      ].map((property) => style.getPropertyValue(property));
    });
  const styled = JSON.stringify(controlStyles());
  const shellSheet = [...document.styleSheets].find((sheet) =>
    [...sheet.cssRules].some(
      (rule) => rule instanceof CSSStyleRule && rule.selectorText === '.igra-shell',
    ),
  );
  check(!!shellSheet, 'Vue shell stylesheet is loaded');
  shellSheet.disabled = true;
  const withoutShell = JSON.stringify(controlStyles());
  shellSheet.disabled = false;
  check(styled === withoutShell, 'Vue styles do not change Tweakpane control styling');

  await move(2);
  check(!menu.inert && !status.inert, 'top edge reveals both bars together');
  check(panesRevealed(), 'top edge reveals both Tweakpanes with the bars');
  pane.main.hidden = true;
  await move(2);
  check(
    pane.main.hidden &&
      getComputedStyle(pane.main.element).display === 'none' &&
      rightPane.getBoundingClientRect().left >= window.innerWidth - 3,
    'bar visibility does not override an explicitly hidden pane',
  );
  pane.main.hidden = false;
  const wordmark = menu.querySelector<HTMLElement>('.igra-wordmark');
  const navigation = menu.querySelector<HTMLElement>('nav');
  const sketchName = menu.querySelector<HTMLElement>('.igra-sketch-name');
  const playback = menu.querySelector<HTMLElement>('.igra-runtime-actions');
  const menuBounds = menu.getBoundingClientRect();
  check(
    wordmark.getBoundingClientRect().right < navigation.getBoundingClientRect().left &&
      navigation.getBoundingClientRect().right < sketchName.getBoundingClientRect().left &&
      sketchName.getBoundingClientRect().right < playback.getBoundingClientRect().left &&
      Math.abs(playback.getBoundingClientRect().right - (menuBounds.right - 20)) < 1,
    'menu follows the logo and playback actions follow the name',
  );
  const originalName = sketchName.textContent;
  sketchName.textContent = 'Long sketch name '.repeat(100);
  check(
    sketchName.scrollWidth > sketchName.clientWidth &&
      getComputedStyle(sketchName).textOverflow === 'ellipsis' &&
      navigation.getBoundingClientRect().right <= sketchName.getBoundingClientRect().left &&
      sketchName.getBoundingClientRect().right < playback.getBoundingClientRect().left &&
      Math.abs(playback.getBoundingClientRect().right - (menuBounds.right - 20)) < 1,
    'long sketch names truncate without displacing menu controls',
  );
  sketchName.textContent = originalName;
  check(
    Math.abs(
      pane.main.element.parentElement.getBoundingClientRect().top -
        menu.getBoundingClientRect().bottom,
    ) < 1,
    'Tweakpane begins below the revealed menu',
  );
  check(
    ![...menu.querySelectorAll('button')].some((button) => button.textContent.trim() === 'Sketch'),
    'settings menu does not offer a sketch controls dialog',
  );
  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await move(200);
  check(menu.inert, 'bars hide after leaving the menu');
  await move(2);
  await new Promise((resolve) => setTimeout(resolve, 50));
  click('Restart');
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(counters.restarted === 1, 'menu runs the restart callback');

  const input = [...pane.main.element.querySelectorAll('.tp-lblv')]
    .find((element) => element.querySelector('.tp-lblv_l')?.textContent === 'speed')
    .querySelector('input');
  input.value = '1.25';
  input.dispatchEvent(new Event('change', { bubbles: true }));
  check(settings.speed === 1.25 && counters.changes > 0, 'Tweakpane edits still update settings');
  await move(window.innerHeight - 2);
  check(!menu.inert && !status.inert, 'bottom edge keeps both bars visible');
  check(panesRevealed(), 'bottom edge reveals both Tweakpanes with the bars');
  check(
    Math.abs(
      pane.main.element.parentElement.getBoundingClientRect().bottom -
        status.getBoundingClientRect().top,
    ) < 1,
    'Tweakpane ends above the revealed status bar',
  );
  check(
    canvas.getBoundingClientRect().top === originalCanvas.top,
    'revealing bars never shifts the canvas',
  );

  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await nextTick();
  check(menu.inert && status.inert, 'bars hide after leaving their edges');
  await move(window.innerHeight - 2);
  check(!menu.inert && !status.inert, 'bottom edge reveals both hidden bars together');
  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 220));
  await nextTick();
  check(menu.inert && status.inert, 'both bars hide together after bottom-edge reveal');
  const hit = document.elementFromPoint(originalCanvas.left + 10, originalCanvas.top + 10);
  check(hit === canvas, 'hidden shell does not intercept canvas input');
  hit.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientY: 200 }));
  check(counters.canvasClicks === 1, 'canvas receives pointer events through the shell');

  ui.showMessage('regression', '<b>literal text</b>', 'info');
  ui.showMessage('regression', '<b>updated text</b>', 'warning');
  await nextTick();
  const notification = document.querySelector('[data-message-id="regression"]');
  check(
    document.querySelectorAll('[data-message-id="regression"]').length === 1 &&
      notification.textContent.includes('<b>updated text</b>') &&
      !notification.querySelector('b'),
    'notifications update by ID and render text safely',
  );
  check(
    Math.abs(notification.getBoundingClientRect().left - 18) < 1,
    'notifications are positioned on the left side',
  );
  const shortWidth = notification.getBoundingClientRect().width;
  ui.showMessage('regression', 'A detailed error message. '.repeat(100), 'error');
  await nextTick();
  const longWidth = notification.getBoundingClientRect().width;
  check(
    shortWidth < longWidth && Math.abs(longWidth - (window.innerWidth - 36)) < 1,
    'notifications grow with content up to the page width with side margins',
  );
  ui.showMessage('regression', 'x'.repeat(2000), 'error');
  await nextTick();
  check(
    notification.scrollWidth <= notification.clientWidth &&
      notification.getBoundingClientRect().right <= window.innerWidth - 18,
    'unbroken error text wraps without overflowing the page',
  );
  ui.showMessage('regression', 'Short error', 'error');
  await nextTick();
  check(
    notification.getBoundingClientRect().width < longWidth,
    'notifications shrink when updated with shorter content',
  );
  notification.querySelector<HTMLButtonElement>('button').click();
  await nextTick();
  check(
    !document.querySelector('[data-message-id="regression"]'),
    'notifications can be dismissed',
  );

  failRestart = true;
  await move(2);
  click('Restart');
  await new Promise((resolve) => setTimeout(resolve, 50));
  check(
    document
      .querySelector('[data-message-id="igra-action-error"]')
      ?.textContent.includes('Regression restart failure'),
    'action failures produce visible notifications',
  );
  failRestart = false;
  ui.hideMessage('igra-action-error');
  ui.dispose();
  await move(2);
  check(
    !document.querySelector('.igra-shell') &&
      !document.documentElement.style.getPropertyValue('--igra-menu-inset') &&
      !document.documentElement.classList.contains('igra-bars-visible'),
    'dispose removes the shell, edge listeners, pane insets and shared reveal',
  );
  await move(200, 2);
  check(leftPane.classList.contains('edge-active'), 'side panes work independently of Vue');
  await move(200);
  const delayedRuntime = { ...runtime, pane: undefined as typeof pane | undefined };
  const delayedUI = new UI({ settings, runtime: delayedRuntime });
  delayedUI.mount();
  await move(200);
  await new Promise((resolve) => setTimeout(resolve, 1400));
  await nextTick();
  check(
    document.getElementById('igra-menubar').inert,
    'bars hide while delayed Tweakpanes are initializing',
  );
  delayedRuntime.pane = pane;
  await new Promise((resolve) => setTimeout(resolve, 350));
  await move(200);
  check(
    !document.getElementById('igra-menubar').inert && panesRevealed(),
    'delayed Tweakpanes receive a synchronized startup preview',
  );
  delayedUI.dispose();
  ui.mount();
  await nextTick();
  check(
    document.querySelectorAll('.igra-shell').length === 1,
    'shell remounts without duplication',
  );
  document.documentElement.dataset.uiTests = 'passed';
  return passed;
}

Object.assign(window, { runUITests: runTests });
