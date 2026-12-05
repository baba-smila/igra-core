window.DEFAULTS = {};
window.CONFIG = {};
window.ASSETS = {};

const { sketch } = await import('../src/runtime/sketch.js');
const { supportedVideoCodecs, videoMimeType } = await import('../src/runtime/videoRecording.js');
let lifecycleInitializations = 0;
const life = sketch(
  { name: 'Menu test', animate: false, speed: 1, background: '#ffffff' },
  () => {
    lifecycleInitializations++;
    return ({ context }) => context.d2?.fillRect(0, 0, 10, 10);
  },
  { boot: false, presets: { Fast: { speed: 2 } } },
);
await life.execute();
Object.assign(window, { menuRuntime: life.context.runtime });

export async function runMenuTests() {
  const runtime = life.context.runtime;
  const passed: string[] = [];
  const check = (condition: unknown, label: string) => {
    if (!condition) throw new Error(label);
    passed.push(label);
  };
  const wait = async (predicate: () => boolean) => {
    const deadline = Date.now() + 5000;
    while (!predicate() && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (!predicate()) throw new Error('Timed out waiting for menu action');
    await new Promise((resolve) => setTimeout(resolve, 100));
  };
  const click = (label: string) => {
    const button = [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')].find(
      (item) => item.querySelector('span')?.textContent === label,
    );
    if (!button || button.disabled) throw new Error(`Action unavailable: ${label}`);
    button.click();
  };
  const key = (name: string, options: KeyboardEventInit = {}) =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options }));
  const exportKey = (name: string, ctrlKey = false) => {
    key('e', { ctrlKey: true });
    key(name, { ctrlKey });
  };
  const originalInputClick = HTMLInputElement.prototype.click;
  const originalToBlob = HTMLCanvasElement.prototype.toBlob;
  const imageQualities: Array<{ type: string; quality: number }> = [];
  HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
    imageQualities.push({ type, quality });
    return originalToBlob.call(this, callback, type, quality);
  };
  const originalPicker = Object.getOwnPropertyDescriptor(window, 'showSaveFilePicker');
  let saved: Blob | undefined;
  let cancelSave = false;
  let savePickerCalls = 0;
  Object.defineProperty(window, 'showSaveFilePicker', {
    configurable: true,
    value: async () => {
      savePickerCalls++;
      if (cancelSave) throw new DOMException('Canceled', 'AbortError');
      return {
        createWritable: async () => ({
          write: async (blob: Blob) => {
            saved = blob;
          },
          close: async () => {},
        }),
      };
    },
  });
  const actionDialogs: string[] = [];
  let cancelRecordingRestart = false;
  let cancelPresetImport = false;
  let promptValue = '';
  const respond = () => {
    const dialog = document.querySelector<HTMLElement>('.igra-action-dialog:not(.igra-video-export-dialog)');
    if (!dialog || dialog.dataset.answered) return;
    dialog.dataset.answered = 'true';
    const title = dialog.querySelector('h2')?.textContent ?? '';
    actionDialogs.push(title);
    if (title === 'Save preset' || title === 'Rename preset') {
      const input = dialog.querySelector<HTMLInputElement>('input');
      input.value = promptValue;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const button =
      (title === 'Recording in progress' && cancelRecordingRestart) ||
      (title === 'Import presets' && cancelPresetImport)
        ? dialog.querySelector<HTMLButtonElement>('button[type="button"]')
        : dialog.querySelector<HTMLButtonElement>('button[type="submit"]');
    button?.click();
  };
  const observer = new MutationObserver(respond);
  observer.observe(document.body, { childList: true, subtree: true });
  try {
    await wait(() => runtime.initialized && !!runtime.presets && !!runtime.history);
    const menuItems = (menu: string) => {
      const details = [
        ...document.querySelectorAll<HTMLDetailsElement>('#igra-menubar details'),
      ].find((element) => element.querySelector('summary')?.textContent === menu);
      return [...details.querySelectorAll('button span')].map((element) => element.textContent);
    };
    check(
      [...document.querySelectorAll('#igra-menubar nav > details > summary')]
        .map((element) => element.textContent)
        .join(',') === 'Sketch,Settings,Export,Presets,Edit,View' &&
        menuItems('Export').includes('PNG image') &&
        !menuItems('Export').includes('Export image (configured format)') &&
        menuItems('Edit').includes('Undo') &&
        menuItems('Settings').includes('General') &&
        !menuItems('Settings').includes('Sketch') &&
        menuItems('View').includes('Fullscreen') &&
        menuItems('Settings').includes('Plugins'),
      'actions are grouped in conventional menus',
    );
    const shortcutLabel = (label: string) =>
      [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')]
        .find((button) => button.querySelector('span')?.textContent === label)
        ?.querySelector('kbd')?.textContent;
    check(
      shortcutLabel('Save settings') === 'Ctrl+S' &&
      shortcutLabel('Plugins') === 'Ctrl+Shift+P' &&
      shortcutLabel('Resources') === 'Ctrl+Shift+R' &&
      shortcutLabel('Save preset') === 'Ctrl+P' &&
      shortcutLabel('PNG image') === 'Ctrl+E, P' &&
      shortcutLabel('SVG image') === 'Ctrl+E, S' &&
      shortcutLabel('Record video') === 'Ctrl+E, V',
      'menu labels match the new shortcuts',
    );
    runtime.history.reset();
    runtime.presets.restoreAuthor('Fast');
    for (const name of Object.keys(runtime.presets.list())) runtime.presets.delete(name);
    await wait(() => {
      const button = [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')].find(
        (item) => item.querySelector('span')?.textContent === 'Existing presets',
      );
      return !!button?.disabled;
    });
    check(true, 'existing presets submenu is disabled when empty');
    runtime.presets.restoreAuthor('Fast');
    await wait(() => {
      const button = [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')].find(
        (item) => item.querySelector('span')?.textContent === 'Existing presets',
      );
      return !!button && !button.disabled;
    });
    await runtime.applySettings({ ...runtime.getOriginalSettings(), speed: 1 }, false);
    await new Promise((resolve) => setTimeout(resolve, 400));
    const initializations = lifecycleInitializations;
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 200, clientY: 2 }));
    const presetsMenu = [
      ...document.querySelectorAll<HTMLDetailsElement>('#igra-menubar details'),
    ].find((menu) => menu.querySelector('summary')?.textContent === 'Presets');
    presetsMenu.open = true;
    const trigger = [...presetsMenu.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
      button.textContent.includes('Existing presets'),
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    trigger.focus();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await wait(
      () =>
        !![...document.querySelectorAll('#igra-menubar button span')].find(
          (item) => item.textContent === 'Fast',
        ),
    );
    await wait(() => document.activeElement?.textContent.includes('Fast'));
    check(true, 'ArrowRight opens the presets submenu and focuses its first item');
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    );
    await wait(
      () => document.activeElement === trigger && !document.querySelector('.igra-submenu-panel'),
    );
    check(presetsMenu.open, 'ArrowLeft returns focus without closing the parent menu');
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await wait(() => document.activeElement?.textContent.includes('Fast'));
    document.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await wait(
      () => document.activeElement === trigger && !document.querySelector('.igra-submenu-panel'),
    );
    check(presetsMenu.open, 'Escape returns focus without closing the parent menu');
    click('Existing presets');
    await wait(() => !!document.querySelector('.igra-submenu-panel'));
    click('Fast');
    await wait(() => runtime.settings.speed === 2);
    check(!presetsMenu.open, 'choosing a preset closes its menu');
    check(runtime.history.undoCount === 1, 'applying an author preset records one history step');
    check(
      lifecycleInitializations === initializations,
      'non-breaking presets preserve runtime state',
    );
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
    await wait(() => runtime.settings.speed === 1);
    check(runtime.history.redoCount === 1, 'keyboard undo restores the prior setting');

    await runtime.applySettings({ ...runtime.getOriginalSettings(), speed: 4 }, false);
    promptValue = 'Saved';
    key('p', { ctrlKey: true });
    await wait(() => !!runtime.presets.get('Saved'));
    check(JSON.stringify(runtime.presets.get('Saved')) === '{"speed":4}', 'save preset stores only changed settings');
    await wait(() => menuItems('Presets').includes('Save preset'));
    presetsMenu.open = true;
    click('Existing presets');
    await wait(() => !![...document.querySelectorAll('.igra-submenu-panel button')].find((item) => item.textContent === 'Saved'));
    const savedPreset = [...document.querySelectorAll<HTMLButtonElement>('.igra-submenu-panel button')].find((item) => item.textContent === 'Saved');
    savedPreset.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 400, clientY: 100 }));
    await wait(() => !!document.querySelector('.igra-preset-context'));
    promptValue = 'Renamed';
    click('Rename');
    await wait(() => !!runtime.presets.get('Renamed'));
    check(!runtime.presets.get('Saved'), 'context menu renames the selected preset');
    presetsMenu.open = true;
    click('Existing presets');
    await wait(() => !![...document.querySelectorAll('.igra-submenu-panel button')].find((item) => item.textContent === 'Renamed'));
    [...document.querySelectorAll<HTMLButtonElement>('.igra-submenu-panel button')].find((item) => item.textContent === 'Renamed').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 400, clientY: 100 }));
    await wait(() => !!document.querySelector('.igra-preset-context'));
    click('Delete');
    await wait(() => !runtime.presets.get('Renamed'));
    check(true, 'context menu deletes the selected preset');
    runtime.presets.create('Saved', { speed: 4 });

    key('s', { ctrlKey: true });
    await wait(() => !!saved);
    const savedDocument = JSON.parse(await saved.text());
    check(
      savedDocument.settings.speed === 4 && !('presets' in savedDocument),
      'settings file contains no presets',
    );
    saved = undefined;
    key('s');
    await new Promise((resolve) => setTimeout(resolve, 100));
    check(!saved, 'unmodified letters no longer trigger actions');
    const editable = document.createElement('input');
    document.body.appendChild(editable);
    editable.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    check(!saved, 'shortcuts do not fire while typing');
    key('e', { ctrlKey: true });
    editable.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true }));
    key('p');
    await new Promise((resolve) => setTimeout(resolve, 100));
    check(!saved, 'typing cancels a pending export sequence');
    editable.remove();
    key('e', { ctrlKey: true });
    window.dispatchEvent(new Event('blur'));
    key('p');
    await new Promise((resolve) => setTimeout(resolve, 100));
    check(!saved, 'window blur cancels a pending export sequence');
    key('E', { ctrlKey: true, shiftKey: true });
    await wait(() => !!saved);
    const presetsDocument = JSON.parse(await saved.text());
    check(presetsDocument.format === 'igra-presets' && !('settings' in presetsDocument) && presetsDocument.presets.Saved.speed === 4, 'preset file contains presets only');
    saved = undefined;

    HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file') return originalInputClick.call(this);
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([JSON.stringify({ ...savedDocument, settings: { speed: 7 } })], 'settings.json', {
          type: 'application/json',
        }),
      );
      Object.defineProperty(this, 'files', { value: transfer.files });
      this.dispatchEvent(new Event('change', { bubbles: true }));
    };
    key('o', { ctrlKey: true });
    await wait(() => runtime.settings.speed === 7);
    check(
      runtime.settings.background === runtime.getOriginalSettings().background,
      'loading partial settings uses original baseline',
    );
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
    await wait(() => runtime.settings.speed === 4);
    check(runtime.presets.get('Saved').speed === 4, 'settings-only load preserves presets');
    const imported: { presets: Record<string, object> } = { ...presetsDocument, presets: { Imported: { speed: 3 } } };
    HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file') return originalInputClick.call(this);
      const transfer = new DataTransfer();
      transfer.items.add(new File([JSON.stringify(imported)], 'presets.json', { type: 'application/json' }));
      Object.defineProperty(this, 'files', { value: transfer.files });
      this.dispatchEvent(new Event('change', { bubbles: true }));
    };
    cancelPresetImport = true;
    key('I', { ctrlKey: true, shiftKey: true });
    await wait(() => actionDialogs.includes('Import presets'));
    check(!!runtime.presets.get('Saved') && !runtime.presets.get('Imported'), 'canceling preset import preserves the library');
    cancelPresetImport = false;
    click('Import presets');
    await wait(() => !!runtime.presets.get('Imported'));
    check(Object.keys(runtime.presets.list()).join() === 'Imported' && runtime.settings.speed === 4, 'import replaces presets without changing settings');
    imported.presets = {};
    click('Import presets');
    await wait(() => Object.keys(runtime.presets.list()).length === 0);
    check(runtime.settings.speed === 4, 'importing an empty presets document clears the library');
    HTMLInputElement.prototype.click = originalInputClick;

    check(
      !![...runtime.pane.main.element.querySelectorAll('.tp-lblv_l')].find(
        (element) => element.textContent === 'speed',
      ),
      'sketch-specific controls remain in Tweakpane',
    );
    key(',', { ctrlKey: true });
    await wait(() => !!documentQuery('.igra-dialog-host-settings'));
    key('P', { ctrlKey: true, shiftKey: true });
    await wait(() => !!documentQuery('.igra-dialog-host-plugins'));
    key('P', { ctrlKey: true, shiftKey: true });
    await wait(() => !documentQuery('.igra-dialog-host-plugins'));
    key('R', { ctrlKey: true, shiftKey: true });
    await wait(() => !!documentQuery('.igra-dialog-host-resources'));
    key('R', { ctrlKey: true, shiftKey: true });
    await wait(() => !documentQuery('.igra-dialog-host-resources'));
    check(true, 'Ctrl+Shift shortcuts toggle Plugins and Resources');
    check(
      !runtime.pane.panes.some((pane) => pane.element.parentElement.classList.contains('pane-1')),
      'system pane is replaced by dialogs',
    );
    check(!!documentQuery('.igra-dialog-host-settings'), 'settings dialog opens');
    const systemDialog = documentQuery('.igra-dialog-host-settings');
    check(
      ['name', 'animate', 'svg', 'background'].every((path) =>
        systemDialog.querySelector(`[data-path="${path}"]`),
      ) && !systemDialog.querySelector('[data-path="gl"]') && !systemDialog.querySelector('.tp-dfwv'),
      'built-in settings are shown as dialog controls',
    );
    check(
      ![...runtime.pane.main.element.querySelectorAll('.tp-lblv_l')].some((element) =>
        ['name', 'animate', 'gl', 'svg', 'seed', 'background'].includes(element.textContent),
      ),
      'built-in settings are absent from the sketch pane',
    );
    const selectSettingsTab = async (label: string) => {
      const tab = [...document.querySelectorAll<HTMLElement>('.igra-dialog-host-settings [role="tab"]')]
        .find((item) => item.textContent === label);
      if (!tab) throw new Error(`Missing settings tab: ${label}`);
      tab.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
      await wait(() => tab.getAttribute('data-state') === 'active');
    };
    const applyDialog = () =>
      [...systemDialog.querySelectorAll<HTMLButtonElement>('.igra-dialog-actions button')]
        .find((button) => button.textContent === 'Apply').click();
    const selectOption = async (label: string, value: string) => {
      const trigger = document.querySelector<HTMLElement>(`[role="combobox"][aria-label="${label}"]`);
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      await wait(() => !!document.querySelector('[role="listbox"]'));
      const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
        .find((item) => item.textContent.replace('✓', '').trim() === value);
      if (!option) throw new Error(`Missing ${label} option ${value}`);
      option.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
      await wait(() => !document.querySelector('[role="listbox"]'));
    };
    await selectSettingsTab('Dimensions');
    const initialDimensions = structuredClone(runtime.settings.dimensions);
    const historyBeforeDraft = runtime.history.undoCount;
    const lifecycleBeforeDraft = lifecycleInitializations;
    const scaleToView = systemDialog.querySelector<HTMLInputElement>('[data-path="dimensions.scaleToView"] input');
    check(!scaleToView.disabled, 'full screen keeps scaling available');
    scaleToView.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    check(runtime.settings.dimensions.scaleToView === initialDimensions.scaleToView &&
      runtime.history.undoCount === historyBeforeDraft &&
      lifecycleInitializations === lifecycleBeforeDraft, 'staged scaling does not change the runtime or history');
    scaleToView.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    systemDialog.querySelector<HTMLInputElement>('.igra-dimensions-fullscreen input').click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    const beforePaper = runtime.history.undoCount;
    await selectOption('Page size', 'A4');
    await new Promise((resolve) => setTimeout(resolve, 50));
    check(runtime.settings.dimensions.width === initialDimensions.width, 'page preset remains staged before Apply');
    applyDialog();
    await wait(
      () => runtime.settings.dimensions.width === 842 && runtime.settings.dimensions.height === 595,
    );
    check(
      runtime.history.undoCount === beforePaper + 1,
      'page preset is recorded as one undo step',
    );
    await wait(() => {
      const undo = [...document.querySelectorAll<HTMLButtonElement>('#igra-menubar button')].find(
        (button) => button.querySelector('span')?.textContent === 'Undo',
      );
      return !!undo && !undo.disabled;
    });
    click('Undo');
    await wait(
      () =>
        runtime.settings.dimensions.width === initialDimensions.width &&
        runtime.settings.dimensions.height === initialDimensions.height,
    );
    check(
      runtime.settings.dimensions.units === initialDimensions.units,
      'undo restores the complete page settings',
    );
    await new Promise((resolve) => setTimeout(resolve, 600));
    await selectSettingsTab('General');

    await runtime.applySettings({ ...runtime.settings, animate: true, svg: false });
    await wait(() => runtime.sketchManager.props.playing);
    const animatedManager = runtime.sketchManager;
    const beforeAnimatedExport = lifecycleInitializations;
    const pickerCallsBeforeCancel = savePickerCalls;
    cancelSave = true;
    exportKey('s');
    await wait(() => savePickerCalls > pickerCallsBeforeCancel);
    check(animatedManager.props.playing && !saved,
      'canceling SVG save leaves animation playing');
    cancelSave = false;
    exportKey('s');
    await wait(() => !!saved);
    check(
      !animatedManager.props.playing && runtime.settings.animate && !runtime.settings.svg &&
      runtime.sketchManager === animatedManager && lifecycleInitializations === beforeAnimatedExport &&
      (await saved.text()).includes('<rect'),
      'SVG export pauses animation and captures a frame without restarting or changing settings',
    );
    saved = undefined;
    exportKey('s');
    await wait(() => !!saved);
    check(!animatedManager.props.playing && (await saved.text()).includes('<rect'),
      'SVG export works while animation is already paused');
    animatedManager.play();
    check(animatedManager.props.playing, 'animation can resume after SVG export');
    saved = undefined;
    await runtime.applySettings({ ...runtime.settings, animate: false, svg: false });
    const stillManager = runtime.sketchManager;
    const beforeStillExport = lifecycleInitializations;
    exportKey('s');
    await wait(() => !!saved);
    check(
      !runtime.settings.svg && runtime.sketchManager === stillManager &&
      lifecycleInitializations === beforeStillExport && (await saved.text()).includes('<rect') &&
      !actionDialogs.includes('Enable SVG capture'),
      'SVG action captures a still without enabling settings, confirming, or restarting',
    );
    check(
      !!documentQuery('[data-message-id="igra-svg-warning"]'),
      'SVG export warns about unsupported drawing',
    );
    saved = undefined;
    await runtime.applySettings({ ...runtime.settings, svg: true });
    const capturedManager = runtime.sketchManager;
    exportKey('s');
    await wait(() => !!saved);
    check(
      runtime.settings.svg && runtime.sketchManager === capturedManager &&
      (await saved.text()).includes('<rect'),
      'SVG export retains the existing continuously captured still',
    );
    saved = undefined;

    runtime.settings.export.image.type = 'jpeg';
    runtime.settings.export.image.quality = 5;
    const renderContext = runtime.renderContext;
    const originalDownload = renderContext.downloadAsImage;
    let runtimeExport: { type: string; quality: number };
    try {
      renderContext.downloadAsImage = async (type, quality) => {
        runtimeExport = { type, quality };
      };
      await runtime.exportImage();
    } finally {
      renderContext.downloadAsImage = originalDownload;
    }
    check(
      runtimeExport?.type === 'png' && runtimeExport.quality === 1,
      'runtime image export also ignores legacy format and quality',
    );
    exportKey('p');
    await wait(() => !!saved);
    check(saved.type === 'image/png', 'Ctrl+E, P exports PNG regardless of legacy format settings');
    saved = undefined;
    click('PNG image');
    await wait(() => !!saved);
    check(saved.type === 'image/png', 'PNG action saves a correctly encoded image');
    saved = undefined;
    exportKey('j', true);
    await wait(() => !!saved);
    check(saved.type === 'image/jpeg', 'JPEG action saves a correctly encoded image');
    saved = undefined;
    if (runtime.props.canvas.toDataURL('image/webp').startsWith('data:image/webp')) {
      exportKey('w');
      await wait(() => !!saved);
      check(saved.type === 'image/webp', 'WebP action saves a correctly encoded image');
    }
    check(
      imageQualities.length >= 2 && imageQualities.every(({ quality }) => quality === 1),
      'all raster formats use maximum quality regardless of legacy settings',
    );

    const videoType = (['webm', 'mp4'] as const).find((type) => supportedVideoCodecs(type).length);
    if (videoType) {
      await selectSettingsTab('Dimensions');
      const priorVideoSettings = JSON.stringify(runtime.settings.export.video);
      exportKey('v');
      await wait(() => !!document.querySelector('.igra-video-export-dialog'));
      const videoDialog = () => document.querySelector<HTMLElement>('.igra-video-export-dialog');
      const videoInput = (name: string) => {
        const label = [...videoDialog().querySelectorAll('label')].find((item) =>
          item.querySelector('span')?.textContent === name,
        );
        return label.querySelector<HTMLInputElement>('input');
      };
      check(
        [...videoDialog().querySelectorAll('.igra-video-export-section')].map((section) => section.textContent).join(',') === 'Video,Audio' &&
          getComputedStyle(videoInput('FPS')).appearance === 'textfield' &&
          !!videoDialog().querySelector('[role="combobox"][aria-label="Format"]') &&
          getComputedStyle(videoInput('Include available audio')).appearance === 'none',
        'video options are separated and use the shared control styling',
      );
      const setVideoInput = (name: string, value: string) => {
        const input = videoInput(name);
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      setVideoInput('FPS', '24');
      videoDialog().querySelector<HTMLButtonElement>('.igra-action-buttons button[type="button"]').click();
      await wait(() => !videoDialog());
      check(!runtime.recording && JSON.stringify(runtime.settings.export.video) === priorVideoSettings, 'canceling video options does not start recording or change settings');

      const originalStartVideo = runtime.startVideo;
      let selectedAudio = false;
      runtime.startVideo = (_type, includeAudio) => { selectedAudio = includeAudio; };
      click('Record video');
      await wait(() => !!videoDialog());
      const audioCheckbox = videoInput('Include available audio') as HTMLInputElement;
      audioCheckbox.checked = true;
      audioCheckbox.dispatchEvent(new Event('change', { bubbles: true }));
      videoDialog().querySelector<HTMLButtonElement>('button[type="submit"]').click();
      await wait(() => selectedAudio);
      check(true, 'video dialog passes the audio inclusion choice to recording');
      runtime.startVideo = originalStartVideo;
      const originalCaptureStream = runtime.props.canvas.captureStream;
      const NativeMediaRecorder = window.MediaRecorder;
      let nativeOptions: MediaRecorderOptions | undefined;
      window.MediaRecorder = class extends NativeMediaRecorder {
        constructor(stream: MediaStream, options?: MediaRecorderOptions) {
          super(stream, options);
          nativeOptions = options;
        }
      };
      let selectedOptions: Parameters<typeof runtime.startVideo> | undefined;
      let capturedFps: number | undefined;
      runtime.startVideo = function (...args) {
        selectedOptions = args;
        return originalStartVideo.apply(this, args);
      };
      runtime.props.canvas.captureStream = function (fps) {
        capturedFps = fps;
        return originalCaptureStream.call(this, fps);
      };
      click('Record video');
      await wait(() => !!videoDialog());
      await selectOption('Format', videoType.toUpperCase());
      await new Promise((resolve) => setTimeout(resolve, 50));
      const codecTrigger = videoDialog().querySelector<HTMLElement>('[role="combobox"][aria-label="Codec"]');
      codecTrigger.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      await wait(() => !!document.querySelector('[role="listbox"]'));
      check(
        [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent.replace('✓', '').trim()).join() ===
          supportedVideoCodecs(videoType).map((codec) => codec.toUpperCase()).join(),
        'video dialog only offers codecs supported for the selected format',
      );
      document.querySelector<HTMLElement>('[role="option"]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
      await wait(() => !document.querySelector('[role="listbox"]'));
      setVideoInput('FPS', '24');
      setVideoInput('Video bitrate (Mbps)', '8');
      setVideoInput('Audio bitrate (kbps)', '256');
      setVideoInput('Audio sample rate (Hz)', '0');
      videoDialog().querySelector<HTMLButtonElement>('button[type="submit"]').click();
      await wait(() => !!videoDialog().querySelector('[role="alert"]'));
      check(!runtime.recording, 'invalid video options do not start recording');
      setVideoInput('Audio sample rate (Hz)', '44100');
      videoDialog().querySelector<HTMLButtonElement>('button[type="submit"]').click();
      await wait(() => runtime.recording);
      runtime.startVideo = originalStartVideo;
      runtime.props.canvas.captureStream = originalCaptureStream;
      window.MediaRecorder = NativeMediaRecorder;
      check(
        selectedOptions?.[0] === videoType && selectedOptions[1] === false &&
          selectedOptions[2].codec === supportedVideoCodecs(videoType)[0] &&
          selectedOptions[2].fps === 24 && selectedOptions[2].videoMBitsPerSecond === 8 &&
          selectedOptions[2].audioKBitsPerSecond === 256 && selectedOptions[2].sampleRate === 44100 &&
          capturedFps === 24 && nativeOptions?.mimeType === videoMimeType(videoType, selectedOptions[2].codec) &&
          nativeOptions.videoBitsPerSecond === 8000000 && nativeOptions.audioBitsPerSecond === 256000 &&
          JSON.stringify(runtime.settings.export.video) === priorVideoSettings,
        'video dialog passes selected options to recording without changing settings',
      );
      await new Promise((resolve) => setTimeout(resolve, 600));
      const previousWidth = runtime.settings.dimensions.width;
      cancelRecordingRestart = true;
      const fullscreen = systemDialog.querySelector<HTMLInputElement>('.igra-dimensions-fullscreen input');
      if (fullscreen.checked) {
        fullscreen.click();
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      let width = document.querySelector<HTMLInputElement>(
        '.igra-dialog-host-settings [data-path="dimensions.width"] input',
      );
      width.value = '400';
      width.dispatchEvent(new Event('change', { bubbles: true }));
      applyDialog();
      await wait(() => actionDialogs.includes('Recording in progress'));
      check(
        runtime.recording && runtime.settings.dimensions.width === previousWidth,
        'canceling recording restart restores the setting',
      );
      cancelRecordingRestart = false;
      width = document.querySelector<HTMLInputElement>(
        '.igra-dialog-host-settings [data-path="dimensions.width"] input',
      );
      width.value = '400';
      width.dispatchEvent(new Event('change', { bubbles: true }));
      applyDialog();
      await wait(() => !runtime.recording && runtime.settings.dimensions.width === 400);
      check(true, 'confirming a breaking edit saves recording and applies the setting');
      await wait(() => !runtime.recording);
      check(true, 'menu starts and saves a supported video recording');
      window.MediaRecorder = class extends NativeMediaRecorder {
        constructor(stream: MediaStream, options?: MediaRecorderOptions) {
          if (options?.mimeType) throw new DOMException('Rejected selected codec', 'NotSupportedError');
          super(stream);
        }
      };
      try {
        let rejected = false;
        try {
          runtime.startVideo(videoType, false, selectedOptions[2]);
        } catch (error) {
          rejected = error instanceof Error && error.message.includes('could not start recording');
        }
        check(rejected && !runtime.recording, 'recorder codec fallback is rejected rather than silently used');
      } finally {
        window.MediaRecorder = NativeMediaRecorder;
      }
    }

    await runtime.applySettings({ ...runtime.settings, animate: true });
    await wait(() => runtime.sketchManager.props.playing);
    await new Promise((resolve) => setTimeout(resolve, 300));
    key(' ');
    await wait(() => !runtime.sketchManager.props.playing);
    check(true, 'Space pauses playback');
    const focusedButton = document.createElement('button');
    document.body.appendChild(focusedButton);
    focusedButton.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    key(' ', { repeat: true });
    await new Promise((resolve) => setTimeout(resolve, 100));
    check(!runtime.sketchManager.props.playing, 'Space on controls and repeated keys do not toggle playback');
    focusedButton.remove();
    key(' ');
    await wait(() => runtime.sketchManager.props.playing);
    key(' ');
    await wait(() => !runtime.sketchManager.props.playing);
    check(true, 'Space resumes and pauses playback');
    const previousManager = runtime.sketchManager;
    click('Restart');
    await wait(() => runtime.sketchManager !== previousManager);
    check(!runtime.sketchManager.props.playing, 'restart preserves paused animation');
    const firstRandom = runtime.props.random();
    await runtime.restartAll();
    check(runtime.props.random() === firstRandom, 'restart resets the opt-in random sequence');

    click('Restore settings');
    await wait(() => runtime.settings.animate === false && runtime.settings.svg === false);
    check(
      runtime.history.undoCount > 0,
      'restore returns to the original settings and is undoable',
    );
    check(
      !actionDialogs.includes('Enable SVG capture') && actionDialogs.includes('Restore settings'),
      'SVG export skips confirmation while restore uses an application dialog',
    );
    return passed;
  } finally {
    observer.disconnect();
    HTMLInputElement.prototype.click = originalInputClick;
    HTMLCanvasElement.prototype.toBlob = originalToBlob;
    if (originalPicker) Object.defineProperty(window, 'showSaveFilePicker', originalPicker);
    else Reflect.deleteProperty(window, 'showSaveFilePicker');
  }
}

function documentQuery(selector: string) {
  return document.querySelector(selector);
}

Object.assign(window, { runMenuTests });
