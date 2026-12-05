import type { DiagnosticEvent, DiagnosticExtension, RenderMetrics } from '../diagnostics.js';

export type DiagnosticState = 'Starting' | 'Failed' | 'Running' | 'Paused' | 'Still' | 'Background';

export interface DiagnosticSnapshot {
  sampledAt: string;
  version: string;
  name: string;
  seed: string;
  state: DiagnosticState;
  renderer: string;
  width: number;
  height: number;
  units: string;
  backingWidth: number;
  backingHeight: number;
  pixelRatio: number | null;
  targetFps: number | null;
  recording: boolean;
  metrics: RenderMetrics;
  extensions: DiagnosticExtension[];
  errors: DiagnosticEvent[];
}

export function diagnosticFinding(snapshot: DiagnosticSnapshot) {
  if (snapshot.state === 'Failed')
    return {
      tone: 'error',
      title: 'Sketch initialization failed',
      detail: 'Review recent errors for the failing operation.',
    };
  if (snapshot.extensions.some((extension) => extension.state === 'Failed'))
    return {
      tone: 'error',
      title: 'An extension failed',
      detail: 'Inspect Plugins & resources, then review its settings and recent errors.',
    };
  if (snapshot.state === 'Background')
    return {
      tone: 'neutral',
      title: 'Background tab',
      detail: 'Cadence measurements are suspended while this tab is hidden.',
    };
  if (snapshot.state !== 'Running')
    return {
      tone: 'neutral',
      title: snapshot.state === 'Still' ? 'Still sketch' : snapshot.state,
      detail: 'CPU cost is measured for individual draws. FPS requires continuous playback.',
    };
  const { cpuP95Ms, budgetMs, measuredFrames } = snapshot.metrics;
  if (measuredFrames >= 20 && cpuP95Ms !== null && budgetMs !== null && cpuP95Ms > budgetMs)
    return {
      tone: 'warning',
      title: 'CPU render cost exceeds the frame budget',
      detail:
        'At least 5% of recent draws exceed the configured budget. Reduce drawing work or canvas resolution.',
    };
  if (snapshot.metrics.fps === null)
    return {
      tone: 'neutral',
      title: 'Waiting for render samples',
      detail:
        'No recent continuous draws are available. If playback should be active, check the console and recent errors.',
    };
  if (measuredFrames < 20)
    return {
      tone: 'neutral',
      title: 'Collecting render samples',
      detail: 'Waiting for at least 20 recent draws before assessing CPU cost.',
    };
  if (snapshot.targetFps !== null && snapshot.metrics.fps < snapshot.targetFps * 0.9)
    return {
      tone: 'warning',
      title: 'Render cadence is below the configured FPS',
      detail: `${snapshot.metrics.fps.toFixed(1)} FPS measured against ${snapshot.targetFps} configured. CPU render cost alone does not explain scheduling, display cadence, or work outside the draw callback.`,
    };
  return {
    tone: 'good',
    title: budgetMs === null ? 'Receiving render samples' : 'CPU render cost is within budget',
    detail:
      'CPU timing does not measure GPU completion, browser compositing, or plugin work outside the draw callback.',
  };
}

export function createDiagnosticReport(
  snapshot: DiagnosticSnapshot,
  browser: string,
  includeDetails = false,
) {
  const { samples, ...metrics } = snapshot.metrics;
  return {
    format: 'igra-diagnostics',
    schemaVersion: 1,
    capturedAt: snapshot.sampledAt,
    exportedAt: new Date().toISOString(),
    igraVersion: snapshot.version,
    browser,
    privateDetailsIncluded: includeDetails,
    finding: diagnosticFinding(snapshot),
    sketch: {
      ...(includeDetails ? { name: snapshot.name, seed: snapshot.seed } : {}),
      state: snapshot.state,
      renderer: snapshot.renderer,
      recording: snapshot.recording,
      targetFps: snapshot.targetFps,
      canvas: {
        width: snapshot.width,
        height: snapshot.height,
        units: snapshot.units,
        backingWidth: snapshot.backingWidth,
        backingHeight: snapshot.backingHeight,
        pixelRatio: snapshot.pixelRatio,
      },
    },
    metrics: {
      ...metrics,
      history: samples.map((sample) => ({
        relativeMs: sample.at - (samples[0]?.at ?? 0),
        cpuMs: sample.cpuMs,
        intervalMs: sample.intervalMs,
      })),
    },
    extensions: snapshot.extensions.map((extension, index) => ({
      ...extension,
      name: includeDetails ? extension.name : `${extension.kind}-${index + 1}`,
    })),
    errors: snapshot.errors.map((error) =>
      includeDetails
        ? { ...error }
        : {
            at: error.at,
            source: error.source.startsWith('plugins.')
              ? 'plugin'
              : error.source.startsWith('resources.')
                ? 'resource'
                : ['render', 'browser', 'boot', 'action'].includes(error.source)
                  ? error.source
                  : 'runtime',
            message: '[Private details omitted]',
          },
    ),
  };
}
