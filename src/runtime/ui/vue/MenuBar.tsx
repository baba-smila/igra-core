import { defineComponent, nextTick, onMounted, onUnmounted, ref } from 'vue';
import type { ShellState } from '../UI.types.js';
import type { ActionId } from '../actions.js';
import { shortcutFor } from '../shortcuts.js';

interface MenuBarProps {
  state: ShellState;
  visible: boolean;
  restart: () => void;
  exportImage: () => void;
  toggleSettings: () => void;
  action: (id: ActionId) => void;
}

export const MenuBar = defineComponent(
  (props: MenuBarProps) => {
    const navigation = ref<HTMLElement>();
    const presetsOpen = ref(false);
    const presetsTrigger = ref<HTMLButtonElement>();
    const presetsPanel = ref<HTMLElement>();
    const contextPanel = ref<HTMLElement>();
    let contextTrigger: HTMLElement | undefined;
    const presetContext = ref<{ name: string; x: number; y: number }>();
    function openPresetsWithKeyboard() {
      presetsOpen.value = true;
      void nextTick(() =>
        presetsPanel.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(),
      );
    }
    function closePresetsWithKeyboard(event: KeyboardEvent) {
      if (presetContext.value) return;
      if (event.key !== 'Escape' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      event.stopPropagation();
      presetsOpen.value = false;
      void nextTick(() => presetsTrigger.value?.focus());
    }
    function closeOtherMenus(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const current = navigation.value?.contains(target) ? target.closest('details') : null;
      navigation.value?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((menu) => {
        if (menu !== current) menu.open = false;
      });
      if (!target.closest('.igra-submenu') && !target.closest('.igra-preset-context')) presetsOpen.value = false;
      if (!target.closest('.igra-preset-context')) presetContext.value = undefined;
    }
    onMounted(() => document.addEventListener('pointerdown', closeOtherMenus));
    onUnmounted(() => document.removeEventListener('pointerdown', closeOtherMenus));

    function item(label: string, id: ActionId, shortcut?: string, disabled = false, presetName?: string) {
      return (
        <button
          type="button"
          role={id.startsWith('rename-preset:') || id.startsWith('delete-preset:') ? 'menuitem' : undefined}
          disabled={disabled || (id !== 'diagnostics' && (!props.state.ready || props.state.busy))}
          onContextmenu={presetName === undefined ? undefined : (event: MouseEvent) => {
            event.preventDefault();
            const details = (event.currentTarget as HTMLElement).closest('details');
            if (!details) return;
            contextTrigger = event.currentTarget as HTMLElement;
            const bounds = details.getBoundingClientRect();
            presetContext.value = {
              name: presetName,
              x: Math.max(0, Math.min(event.clientX, window.innerWidth - 180) - bounds.left),
              y: Math.max(0, Math.min(event.clientY, window.innerHeight - 100) - bounds.top),
            };
            void nextTick(() => contextPanel.value?.querySelector<HTMLButtonElement>('button')?.focus());
          }}
          onClick={(event: MouseEvent) => {
            const target = event.currentTarget;
            if (target instanceof HTMLElement) {
              target.closest('details')?.removeAttribute('open');
            }
            presetsOpen.value = false;
            presetContext.value = undefined;
            props.action(id);
          }}
        >
          <span>{label}</span>
          {(shortcut || shortcutFor(id)) && <kbd>{shortcut || shortcutFor(id)}</kbd>}
        </button>
      );
    }

    return () => (
      <header
        id="igra-menubar"
        class={['igra-menubar', { 'is-visible': props.visible }]}
        inert={!props.visible}
        aria-hidden={!props.visible}
      >
        <span class="igra-wordmark" aria-label="IGRA">
          igra
        </span>
        <nav ref={navigation} aria-label="Sketch controls">
          <details>
            <summary>Sketch</summary>
            <div class="igra-menu">
              {item('Load settings', 'load-settings')}
              {item('Save settings', 'save-settings')}
            </div>
          </details>
          <details>
            <summary>Settings</summary>
            <div class="igra-menu">
              {item('General', 'settings')}
              {item('Resources', 'resources')}
              {item('Plugins', 'plugins')}
            </div>
          </details>
          <details>
            <summary>Export</summary>
            <div class="igra-menu">
              {item('PNG image', 'image-png')}
              {item('JPEG image', 'image-jpeg')}
              {item('WebP image', 'image-webp')}
              {item('SVG image', 'image-svg')}
              <hr />
              {item(props.state.recording ? 'Stop recording' : 'Record video', 'record')}
            </div>
          </details>
          <details onToggle={(event: Event) => {
            if (!(event.currentTarget as HTMLDetailsElement).open) {
              presetContext.value = undefined;
              presetsOpen.value = false;
            }
          }}>
            <summary>Presets</summary>
            <div class="igra-menu">
              <div
                class="igra-submenu"
                onMouseenter={() => {
                  if (props.state.presets.length) presetsOpen.value = true;
                }}
                onMouseleave={() => {
                  if (!presetContext.value) presetsOpen.value = false;
                }}
              >
                <button
                  ref={presetsTrigger}
                  type="button"
                  disabled={!props.state.presets.length || !props.state.ready || props.state.busy}
                  aria-haspopup="true"
                  aria-expanded={presetsOpen.value}
                  onClick={() => {
                    presetsOpen.value = !presetsOpen.value;
                  }}
                  onKeydown={(event) => {
                    if (event.key === 'ArrowRight' && props.state.presets.length) {
                      event.preventDefault();
                      openPresetsWithKeyboard();
                    } else if (presetsOpen.value) closePresetsWithKeyboard(event);
                  }}
                >
                  <span>Existing presets</span>
                  <span aria-hidden="true">›</span>
                </button>
                {presetsOpen.value && props.state.presets.length > 0 && (
                  <div
                    ref={presetsPanel}
                    class="igra-submenu-panel"
                    onKeydown={closePresetsWithKeyboard}
                  >
                    {props.state.presets.map((name) => item(name, `preset:${name}`, undefined, false, name))}
                  </div>
                )}
              </div>
              <hr />
              {item('Save preset', 'save-preset')}
              {item('Import presets', 'import-presets')}
              {item('Export presets', 'export-presets', undefined, !props.state.presets.length)}
            </div>
            {presetContext.value && (
              <div ref={contextPanel} class="igra-menu igra-preset-context" role="menu" aria-label={`Actions for ${presetContext.value.name}`} style={{ left: `${presetContext.value.x}px`, top: `${presetContext.value.y}px` }} onKeydown={(event: KeyboardEvent) => {
                if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); presetContext.value = undefined; void nextTick(() => contextTrigger?.focus()); }
              }}>
                {item('Rename', `rename-preset:${presetContext.value.name}`)}
                {item('Delete', `delete-preset:${presetContext.value.name}`)}
              </div>
            )}
          </details>
          <details>
            <summary>Edit</summary>
            <div class="igra-menu">
              {item('Undo', 'undo', 'Ctrl+Z', !props.state.canUndo)}
              {item('Redo', 'redo', 'Ctrl+Shift+Z', !props.state.canRedo)}
              <hr />
              {item('Copy settings', 'copy-settings')}
            </div>
          </details>
          <details>
            <summary>View</summary>
            <div class="igra-menu">
              {item('Fullscreen', 'fullscreen')}
              {item('Diagnostics', 'diagnostics')}
            </div>
          </details>
        </nav>
        <span class="igra-sketch-name" title={props.state.name}>
          {props.state.name}
        </span>
        <div class="igra-runtime-actions" role="group" aria-label="Sketch playback">
          {[
            {
              label: props.state.playing ? 'Pause' : 'Resume',
              id: 'pause' as const,
              disabled: !props.state.animated,
              path: props.state.playing ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z',
            },
            {
              label: 'Restart',
              id: 'restart' as const,
              disabled: false,
              path: 'M20 7v5h-5M20 12a8 8 0 1 0-2.2 5.5',
            },
            {
              label: 'Restore settings',
              id: 'restore' as const,
              disabled: false,
              path: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
            },
          ].map(({ label, id, disabled, path }) => (
            <button
              type="button"
              class="igra-runtime-action"
              aria-label={label}
              title={`${label} · ${shortcutFor(id)}`}
              disabled={disabled || !props.state.ready || props.state.busy}
              onClick={() => props.action(id)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d={path} />
              </svg>
              <span class="igra-action-label">{label}</span>
            </button>
          ))}
        </div>
      </header>
    );
  },
  {
    name: 'IgraMenuBar',
    props: ['state', 'visible', 'restart', 'exportImage', 'toggleSettings', 'action'],
  },
);
