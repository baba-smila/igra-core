import { defineComponent, watch } from 'vue';
import type { ShellState } from '../UI.types.js';
import { MenuBar } from './MenuBar.js';
import { StatusBar } from './StatusBar.js';
import { Notifications } from './Notifications.js';
import { useShellVisibility } from './useShellVisibility.js';
import type { ActionId } from '../actions.js';

interface ShellProps {
  state: ShellState;
  restart: () => void;
  exportImage: () => void;
  toggleSettings: () => void;
  dismissMessage: (id: string) => void;
  action: (id: ActionId) => void;
}

export const Shell = defineComponent(
  (props: ShellProps) => {
    const { root, barsVisible, reveal, preview } = useShellVisibility();
    let awaitingPanes = !props.state.hasSettings;
    watch(
      () => props.state.hasSettings,
      (hasSettings) => {
        if (hasSettings && awaitingPanes) {
          awaitingPanes = false;
          preview();
        }
      },
    );

    return () => (
      <div ref={root} class="igra-shell">
        <button
          type="button"
          class="igra-shell-reveal igra-shell-reveal-top"
          aria-controls="igra-menubar igra-statusbar"
          aria-expanded={barsVisible.value}
          onClick={() => reveal(true)}
        >
          Show sketch menu
        </button>
        <MenuBar
          state={props.state}
          visible={barsVisible.value}
          restart={props.restart}
          exportImage={props.exportImage}
          toggleSettings={props.toggleSettings}
          action={props.action}
        />
        <button
          type="button"
          class="igra-shell-reveal igra-shell-reveal-bottom"
          aria-controls="igra-menubar igra-statusbar"
          aria-expanded={barsVisible.value}
          onClick={() => reveal(true)}
        >
          Show sketch status
        </button>
        <StatusBar state={props.state} visible={barsVisible.value} />
        <Notifications messages={props.state.messages} dismiss={props.dismissMessage} />
      </div>
    );
  },
  {
    name: 'IgraShell',
    props: [
      'state',
      'restart',
      'exportImage',
      'toggleSettings',
      'dismissMessage',
      'action',
    ],
  },
);
