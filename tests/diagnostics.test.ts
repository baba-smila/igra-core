import assert from 'node:assert/strict';
import test from 'node:test';
import { RuntimeDiagnostics } from '../src/runtime/diagnostics.js';

test('counts actual renders independently of animation frame positions', () => {
  const diagnostics = new RuntimeDiagnostics();
  for (let i = 0; i < 121; i++) diagnostics.record((i * 1000) / 60, (i * 1000) / 60 + 3, true);
  const metrics = diagnostics.snapshot(2000, 60, true);
  assert.equal(metrics.totalRenders, 121);
  assert.ok(Math.abs(metrics.fps - 60) < 0.001);
  assert.equal(metrics.cpuMeanMs, 3);
  assert.equal(metrics.cpuP95Ms, 3);
  assert.equal(metrics.overBudget, 0);
});

test('pause and visibility boundaries do not become slow frames', () => {
  const diagnostics = new RuntimeDiagnostics();
  diagnostics.record(0, 1, true);
  diagnostics.record(20, 21, true);
  assert.equal(diagnostics.snapshot(20, 50, false).fps, null);
  diagnostics.breakInterval();
  diagnostics.record(10000, 10001, true);
  assert.equal(diagnostics.snapshot(10001, 50, true).fps, null);
  diagnostics.record(10020, 10021, true);
  assert.equal(diagnostics.snapshot(10021, 50, true).fps, 50);
  diagnostics.record(10040, 10041, false);
  diagnostics.record(20000, 20001, true);
  assert.equal(diagnostics.snapshot(20001, 50, true).fps, null);
});

test('short playback boundaries discard stale cadence without losing CPU history', () => {
  const diagnostics = new RuntimeDiagnostics();
  diagnostics.record(0, 1, true);
  diagnostics.record(20, 21, true);
  diagnostics.breakInterval();
  assert.equal(diagnostics.snapshot(30, 50, true).fps, null);
  diagnostics.record(40, 41, true);
  assert.equal(diagnostics.snapshot(41, 50, true).fps, null);
  diagnostics.record(50, 51, true);
  assert.equal(diagnostics.snapshot(51, 50, true).fps, 100);
  assert.equal(diagnostics.snapshot(51, 50, true).totalRenders, 4);
});

test('reports nearest-rank p95 and exact CPU budget violations', () => {
  const diagnostics = new RuntimeDiagnostics();
  for (let i = 0; i < 20; i++) diagnostics.record(i * 50, i * 50 + i + 1, true);
  const metrics = diagnostics.snapshot(1000, 100, true);
  assert.equal(metrics.cpuP95Ms, 19);
  assert.equal(metrics.intervalP95Ms, 50);
  assert.equal(metrics.overBudget, 10);
  assert.equal(metrics.measuredFrames, 20);
  assert.equal(metrics.budgetMs, 10);
});

test('bounds history, isolates snapshots and resets measurement sessions', () => {
  const diagnostics = new RuntimeDiagnostics();
  for (let i = 0; i < 900; i++) diagnostics.record(i * 20, i * 20 + 2, true);
  const snapshot = diagnostics.snapshot(18000, 50, true);
  assert.equal(snapshot.totalRenders, 900);
  assert.equal(snapshot.samples.length, 600);
  assert.equal(snapshot.samples[0].at, 6000);
  snapshot.samples[0].cpuMs = 900;
  assert.equal(diagnostics.snapshot(18000, 50, true).samples[0].cpuMs, 2);
  diagnostics.resetMetrics();
  assert.equal(diagnostics.snapshot(18000, 50, true).totalRenders, 0);
  assert.equal(diagnostics.snapshot(18000, 50, true).cpuP95Ms, null);
});

test('empty and stale measurements are unavailable, not zero-performance claims', () => {
  const diagnostics = new RuntimeDiagnostics();
  diagnostics.record(0, 1, false);
  const metrics = diagnostics.snapshot(3000, 0, true);
  assert.equal(metrics.fps, null);
  assert.equal(metrics.cpuMeanMs, null);
  assert.equal(metrics.budgetMs, null);
  assert.equal(metrics.measuredFrames, 0);
});

test('still and paused sketches retain their latest draw cost', () => {
  const diagnostics = new RuntimeDiagnostics();
  diagnostics.record(0, 7, false);
  const metrics = diagnostics.snapshot(3000, 60, false);
  assert.equal(metrics.fps, null);
  assert.equal(metrics.cpuMeanMs, 7);
  assert.equal(metrics.measuredFrames, 1);
});

test('bounds errors and records explicit extension states', () => {
  const diagnostics = new RuntimeDiagnostics();
  for (let i = 0; i < 55; i++) diagnostics.error('render', new Error(`Failure ${i}`));
  assert.equal(diagnostics.errors.length, 50);
  assert.equal(diagnostics.errors[0].message, 'Failure 5');
  diagnostics.setExtension('plugins', 'audio', 'Initializing');
  diagnostics.setExtension('plugins', 'audio', 'Failed');
  assert.equal(diagnostics.extensions.size, 1);
  assert.equal(diagnostics.extensions.get('plugins.audio').state, 'Failed');
});
