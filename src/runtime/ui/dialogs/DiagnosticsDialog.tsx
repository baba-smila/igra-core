import { createApp, defineComponent, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import type { App } from 'vue';
import { DialogContent, DialogDescription, DialogRoot, DialogTitle } from 'reka-ui';
import type { DiagnosticSnapshot } from '../diagnosticsReport.js';
import { createDiagnosticReport, diagnosticFinding } from '../diagnosticsReport.js';
import { saveBlob, selectSaveDestination } from '../fileActions.js';
import { useDialogDrag } from './useDialogDrag.js';
import './DiagnosticsDialog.scss';

interface DiagnosticsSource {
  snapshot: () => DiagnosticSnapshot;
  reset: () => void;
  settings: () => void;
  notify: (message: string, type: 'success' | 'error') => void;
}

function number(value: number | null, unit = '') {
  return value === null ? 'Unavailable' : `${value.toFixed(1)}${unit}`;
}

const DiagnosticsDialog = defineComponent(
  (props: { source: DiagnosticsSource; close: () => void }) => {
    const snapshot = shallowRef(props.source.snapshot());
    const frozen = ref(false);
    const details = ref(false);
    const pending = ref(false);
    const feedback = ref('');
    const drag = useDialogDrag();
    let timer: ReturnType<typeof setInterval>;
    onMounted(() => {
      timer = setInterval(() => {
        if (!frozen.value) snapshot.value = props.source.snapshot();
      }, 250);
    });
    onUnmounted(() => clearInterval(timer));

    async function report(download: boolean) {
      pending.value = true;
      feedback.value = '';
      try {
        const text = JSON.stringify(
          createDiagnosticReport(snapshot.value, navigator.userAgent, details.value),
          null,
          2,
        );
        if (download) {
          const filename = 'igra-diagnostics.json';
          const handle = await selectSaveDestination(filename, 'application/json', 'json');
          await saveBlob(new Blob([text], { type: 'application/json' }), filename, handle);
          feedback.value = 'Report exported';
        } else {
          if (!navigator.clipboard?.writeText)
            throw new Error('Clipboard is unavailable. Use Export JSON instead.');
          await navigator.clipboard.writeText(text);
          feedback.value = 'Report copied';
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        const message = error instanceof Error ? error.message : String(error);
        feedback.value = message;
        props.source.notify(`Diagnostics report failed: ${message}`, 'error');
      } finally {
        pending.value = false;
      }
    }

    return () => {
      const data = snapshot.value;
      const metrics = data.metrics;
      const finding = diagnosticFinding(data);
      const history = metrics.samples.slice(-180);
      const max = Math.max(
        1,
        (metrics.budgetMs ?? 0) * 1.5,
        ...history.map((sample) => sample.cpuMs * 1.2),
      );
      const points = history
        .map(
          (sample, index) =>
            `${(index / Math.max(1, history.length - 1)) * 560},${100 - (sample.cpuMs / max) * 90}`,
        )
        .join(' ');
      const budgetY = metrics.budgetMs === null ? null : 100 - (metrics.budgetMs / max) * 90;
      const load =
        metrics.cpuP95Ms === null || metrics.budgetMs === null
          ? null
          : (metrics.cpuP95Ms / metrics.budgetMs) * 100;
      const row = (label: string, value: string) => (
        <div>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      );
      return (
        <DialogRoot
          open
          modal={false}
          {...{
            'onUpdate:open': (open: boolean) => {
              if (!open) props.close();
            },
          }}
        >
          <DialogContent
            class="igra-diagnostics-dialog"
            style={{ translate: `${drag.offset.value.x}px ${drag.offset.value.y}px` }}
            onPointerDownOutside={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
          >
            <header class="igra-diagnostics-header" onPointerdown={drag.start}>
              <div>
                <DialogTitle>Diagnostics</DialogTitle>
                <DialogDescription>
                  {data.name} <span aria-hidden="true">/</span> Runtime inspector
                </DialogDescription>
              </div>
              <div class="igra-diagnostics-header-actions">
                <span
                  class={[
                    'igra-diagnostics-state',
                    { 'is-running': data.state === 'Running' && !frozen.value },
                  ]}
                >
                  <i aria-hidden="true" />
                  {frozen.value ? 'Snapshot' : data.state}
                </span>
                <button
                  class="igra-diagnostics-close"
                  aria-label="Close Diagnostics"
                  onClick={props.close}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                    <path d="m3 3 8 8M11 3l-8 8" />
                  </svg>
                </button>
              </div>
            </header>
            <div class="igra-diagnostics-body">
              <div class="igra-diagnostics-metrics">
                <div>
                  <span>Actual FPS</span>
                  <strong>{metrics.fps === null ? '\u2014' : metrics.fps.toFixed(1)}</strong>
                  <small>
                    {data.targetFps === null ? 'Display-paced' : `${data.targetFps} FPS configured`}
                  </small>
                </div>
                <div>
                  <span>CPU render</span>
                  <strong>
                    {metrics.cpuMeanMs === null ? '\u2014' : metrics.cpuMeanMs.toFixed(2)}
                    {metrics.cpuMeanMs !== null && <em>ms</em>}
                  </strong>
                  <small>
                    {data.state === 'Running' ? 'Mean / last 2 seconds' : 'Latest draws'}
                  </small>
                </div>
                <div>
                  <span>CPU p95</span>
                  <strong>
                    {metrics.cpuP95Ms === null ? '\u2014' : metrics.cpuP95Ms.toFixed(2)}
                    {metrics.cpuP95Ms !== null && <em>ms</em>}
                  </strong>
                  <small>95th percentile</small>
                </div>
              </div>
              <section class="igra-diagnostics-chart" aria-label="CPU render history">
                <div class="igra-diagnostics-section-heading">
                  <h3>Render history</h3>
                  <div>
                    <span class="igra-diagnostics-legend" />
                    CPU <span class="igra-diagnostics-budget-legend" />
                    Budget
                  </div>
                </div>
                <svg
                  viewBox="0 0 560 112"
                  role="img"
                  aria-label={`CPU render time for the last ${history.length} draws; scale ${max.toFixed(1)} milliseconds`}
                >
                  {[25, 50, 75, 100].map((y) => (
                    <line class="igra-diagnostics-grid" x1="0" x2="560" y1={y} y2={y} />
                  ))}
                  {budgetY !== null && (
                    <line
                      class="igra-diagnostics-budget-line"
                      x1="0"
                      x2="560"
                      y1={budgetY}
                      y2={budgetY}
                    />
                  )}
                  {history.length > 0 && (
                    <polyline class="igra-diagnostics-trace" points={points} />
                  )}
                  {!history.length && (
                    <text x="280" y="60" text-anchor="middle">
                      Waiting for draws
                    </text>
                  )}
                </svg>
                <div class="igra-diagnostics-chart-caption">
                  <span>
                    {history.length} recent draws / {max.toFixed(1)} ms scale
                  </span>
                  <span>Now</span>
                </div>
              </section>
              <div class="igra-diagnostics-budget">
                <div>
                  <span>CPU frame budget</span>
                  <strong>
                    {metrics.budgetMs === null
                      ? 'Not configured'
                      : load === null
                        ? 'Waiting for draws'
                        : `${load.toFixed(0)}% at p95`}
                  </strong>
                </div>
                <div
                  class="igra-diagnostics-meter"
                  role={load === null ? undefined : 'meter'}
                  aria-label="CPU frame budget usage"
                  aria-valuemin={load === null ? undefined : 0}
                  aria-valuemax={load === null ? undefined : 100}
                  aria-valuenow={load === null ? undefined : Math.min(100, load)}
                  aria-valuetext={load === null ? 'Unavailable' : `${load.toFixed(0)} percent`}
                >
                  <span
                    class={{ 'is-over': load !== null && load > 100 }}
                    style={{ width: `${Math.min(100, load ?? 0)}%` }}
                  />
                </div>
                <p>
                  {metrics.budgetMs === null
                    ? 'Set animation FPS to define a budget'
                    : `${metrics.overBudget} / ${metrics.measuredFrames} sampled draws over budget`}{' '}
                  <span>Cadence p95: {number(metrics.intervalP95Ms, ' ms')}</span>
                </p>
              </div>
              <section class={['igra-diagnostics-finding', `is-${finding.tone}`]}>
                <i aria-hidden="true" />
                <div>
                  <h3>{finding.title}</h3>
                  <p>{finding.detail}</p>
                </div>
              </section>
              <details class="igra-diagnostics-details" open>
                <summary>
                  Runtime <span>{data.renderer}</span>
                </summary>
                <dl>
                  {row('Canvas', `${data.width} x ${data.height} ${data.units}`)}
                  {row('Backing buffer', `${data.backingWidth} x ${data.backingHeight} px`)}
                  {row('Pixel ratio', number(data.pixelRatio))}
                  {row('Seed', data.seed || 'Not set')}
                  {row('Draws since reset', String(metrics.totalRenders))}
                  {row('Recording', data.recording ? 'Active' : 'Inactive')}
                  {row('IGRA version', data.version)}
                </dl>
              </details>
              <details class="igra-diagnostics-details">
                <summary>
                  Plugins &amp; resources <span>{data.extensions.length}</span>
                </summary>
                {!data.extensions.length && <p>No registered extensions.</p>}
                <dl>
                  {data.extensions.map((extension) => (
                    <div key={`${extension.kind}.${extension.name}`}>
                      <dt>
                        {extension.name}
                        <small>{extension.kind === 'plugins' ? 'Plugin' : 'Resource'}</small>
                      </dt>
                      <dd class={{ 'is-error': extension.state === 'Failed' }}>
                        {extension.state}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p>
                  Ready means framework initialization completed, not a device-health guarantee.
                </p>
              </details>
              <details class="igra-diagnostics-details">
                <summary>
                  Recent errors{' '}
                  <span class={{ 'is-error': data.errors.length > 0 }}>{data.errors.length}</span>
                </summary>
                {!data.errors.length && <p>No captured errors in this session.</p>}
                <div class="igra-diagnostics-errors">
                  {[...data.errors].reverse().map((error) => (
                    <article>
                      <div>
                        <strong>{error.source}</strong>
                        <time datetime={error.at}>{new Date(error.at).toLocaleTimeString()}</time>
                      </div>
                      <p>{error.message}</p>
                    </article>
                  ))}
                </div>
              </details>
              <label class="igra-diagnostics-privacy">
                <input
                  type="checkbox"
                  checked={details.value}
                  onChange={(event) => {
                    details.value = (event.target as HTMLInputElement).checked;
                  }}
                />
                <span>
                  Include private details in reports
                  <small>
                    {details.value
                      ? 'Includes names, seed and error text. Review for private URLs or identifiers before sharing.'
                      : 'Names, seed and error text are omitted. Arbitrary settings and device IDs are never collected.'}
                  </small>
                </span>
              </label>
            </div>
            <footer class="igra-diagnostics-footer">
              <div class="igra-diagnostics-tools">
                <button
                  aria-pressed={frozen.value}
                  onClick={() => {
                    frozen.value = !frozen.value;
                    if (!frozen.value) snapshot.value = props.source.snapshot();
                  }}
                >
                  {frozen.value ? 'Resume live' : 'Freeze'}
                </button>
                <button
                  onClick={() => {
                    props.source.reset();
                    snapshot.value = props.source.snapshot();
                    feedback.value = '';
                  }}
                >
                  Reset metrics
                </button>
                <button onClick={props.source.settings}>Settings</button>
              </div>
              <div class="igra-diagnostics-export">
                <button disabled={pending.value} onClick={() => report(false)}>
                  Copy report
                </button>
                <button
                  disabled={pending.value}
                  class="igra-diagnostics-primary"
                  onClick={() => report(true)}
                >
                  Export JSON
                </button>
              </div>
              <span class="igra-diagnostics-feedback" role="status">
                {feedback.value}
              </span>
            </footer>
          </DialogContent>
        </DialogRoot>
      );
    };
  },
  { props: ['source', 'close'] },
);

export function createDiagnosticsDialog(source: DiagnosticsSource) {
  let app: App | undefined;
  let host: HTMLElement | undefined;
  let previous: Element | null = null;
  function dispose() {
    app?.unmount();
    app = undefined;
    host?.remove();
    host = undefined;
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    previous = null;
  }
  return {
    toggle() {
      if (app) {
        dispose();
        return;
      }
      previous = document.activeElement;
      host = document.createElement('div');
      host.className = 'igra-diagnostics-host';
      document.body.appendChild(host);
      app = createApp(DiagnosticsDialog, { source, close: dispose });
      try {
        app.mount(host);
      } catch (error) {
        dispose();
        throw error;
      }
    },
    dispose,
  };
}
