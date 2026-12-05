import { computed, defineComponent } from 'vue';
import type { ShellState } from '../UI.types.js';
import { fpsSparkline } from '../fpsHistory.js';

interface StatusBarProps {
  state: ShellState;
  visible: boolean;
}

export const StatusBar = defineComponent(
  (props: StatusBarProps) => {
    const label = computed(() => {
      const { busy, failed, ready, animated } = props.state;
      if (busy) return 'Working';
      if (failed) return 'Error';
      if (!ready) return 'Starting';
      if (props.state.recording) return 'Recording';
      return animated ? (props.state.playing ? 'Running' : 'Paused') : 'Still';
    });
    const graph = computed(() => fpsSparkline(props.state.fpsHistory, props.state.targetFps));

    return () => (
      <footer
        id="igra-statusbar"
        class={['igra-statusbar', { 'is-visible': props.visible }]}
        inert={!props.visible}
        aria-hidden={!props.visible}
      >
        <span class="igra-runtime-status">
          <span
            class={[
              'igra-status-dot',
              { 'is-ready': props.state.ready, 'is-error': props.state.failed },
            ]}
          />
          {label.value}
        </span>
        <span class="igra-resolution">
          {props.state.width} {'\u00d7'} {props.state.height}
        </span>
        {props.state.animated && (
          <span
            class={[
              'igra-fps',
              { 'is-inactive': !props.state.playing || props.state.fps === null },
            ]}
          >
            <svg
              class="igra-fps-graph"
              width="90"
              height="20"
              viewBox="2 2 84 16"
              preserveAspectRatio="none"
              role="img"
              aria-label="Recent measured FPS history"
            >
              <title>
                Recent render cadence / up to 10 seconds. Gaps indicate unavailable samples.
                {props.state.targetFps !== null
                  ? ` Dashed line: ${props.state.targetFps} FPS configured.`
                  : ''}
              </title>
              <path class="igra-fps-baseline" d="M2 18H86" />
              {graph.value.targetY !== null && (
                <path class="igra-fps-target" d={`M2 ${graph.value.targetY}H86`} />
              )}
              {graph.value.paths.map((path, index) => (
                <path key={index} class="igra-fps-trace" d={path} />
              ))}
            </svg>
            <span class="igra-fps-count">
              {props.state.fps === null ? 'FPS \u2014' : `${Math.round(props.state.fps)} FPS`}
            </span>
          </span>
        )}
        <span class="igra-status-hint">Ctrl+E, P to export PNG</span>
      </footer>
    );
  },
  { name: 'IgraStatusBar', props: ['state', 'visible'] },
);
