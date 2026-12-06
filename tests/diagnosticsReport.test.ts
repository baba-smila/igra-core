import assert from 'node:assert/strict';
import test from 'node:test';
import { RuntimeDiagnostics } from '../src/runtime/diagnostics.js';
import { createDiagnosticReport, diagnosticFinding } from '../src/runtime/ui/diagnosticsReport.js';
import type { DiagnosticSnapshot } from '../src/runtime/ui/diagnosticsReport.js';

function snapshot(): DiagnosticSnapshot {
  const diagnostics = new RuntimeDiagnostics();
  for (let i = 0; i < 60; i++) diagnostics.record(i * 20, i * 20 + 3, true);
  return {
    sampledAt: '2026-12-05T18:00:00.000Z',
    version: '1.0.0-alpha.0',
    name: 'Private sketch',
    seed: 'private-seed',
    state: 'Running',
    renderer: 'Canvas 2D',
    width: 640,
    height: 480,
    units: 'px',
    backingWidth: 1280,
    backingHeight: 960,
    pixelRatio: 2,
    targetFps: 50,
    recording: false,
    metrics: diagnostics.snapshot(1200, 50, true),
    extensions: [{ kind: 'resources', name: 'private-device', state: 'Ready' }],
    errors: [
      {
        at: '2026-12-05T18:00:00.000Z',
        source: 'resources.private-device',
        message: 'Failed https://private.example/?token=secret',
      },
    ],
  };
}

test('default report allowlists metadata and omits private identity and error text', () => {
  const data = snapshot();
  const report = createDiagnosticReport(data, 'Test browser');
  assert.equal(report.format, 'igra-diagnostics');
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.capturedAt, data.sampledAt);
  assert.equal(report.metrics.history.length, 60);
  assert.equal(report.metrics.history[0].relativeMs, 0);
  assert.equal(report.sketch.canvas.backingWidth, 1280);
  assert.equal(report.privateDetailsIncluded, false);
  const text = JSON.stringify(report);
  for (const privateValue of [
    'Private sketch',
    'private-seed',
    'private-device',
    'private.example',
    'secret',
  ]) {
    assert.ok(!text.includes(privateValue), `Report leaked ${privateValue}`);
  }
});

test('private details require explicit opt-in and reports do not mutate their source', () => {
  const data = snapshot();
  const report = createDiagnosticReport(data, 'Test browser', true);
  assert.equal(report.sketch.name, 'Private sketch');
  assert.equal(report.sketch.seed, 'private-seed');
  assert.equal(report.errors[0].message, data.errors[0].message);
  report.extensions[0].state = 'Failed';
  assert.equal(data.extensions[0].state, 'Ready');
});

test('findings distinguish disabled playback, missing data and measured budget violations', () => {
  const data = snapshot();
  assert.equal(diagnosticFinding(data).tone, 'good');
  data.metrics.fps = 30;
  assert.equal(diagnosticFinding(data).title, 'Render cadence is below the configured FPS');
  data.metrics.fps = 50;
  data.metrics.cpuP95Ms = 22;
  assert.equal(diagnosticFinding(data).tone, 'warning');
  data.state = 'Paused';
  assert.equal(diagnosticFinding(data).tone, 'neutral');
  data.state = 'Background';
  assert.equal(diagnosticFinding(data).title, 'Background tab');
  data.state = 'Running';
  data.metrics.cpuP95Ms = 1;
  data.metrics.fps = null;
  assert.equal(diagnosticFinding(data).title, 'Waiting for render samples');
  data.extensions[0].state = 'Failed';
  assert.equal(diagnosticFinding(data).tone, 'error');
});
