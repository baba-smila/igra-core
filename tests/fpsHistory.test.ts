import assert from 'node:assert/strict';
import test from 'node:test';
import { fpsHistory, fpsSparkline } from '../src/runtime/ui/fpsHistory.js';

test('aggregates measured intervals rather than animation positions', () => {
  const history = fpsHistory(
    [
      { at: 10, cpuMs: 1, intervalMs: null },
      { at: 20, cpuMs: 1, intervalMs: 10 },
      { at: 40, cpuMs: 1, intervalMs: 20 },
      { at: 260, cpuMs: 1, intervalMs: 20 },
    ],
    300,
    true,
  );
  assert.equal(history.length, 40);
  assert.equal(history[38], 1000 / 15);
  assert.equal(history[39], 50);
  assert.equal(history[37], null);
});

test('history holds on pause and leaves gaps instead of inventing zero FPS', () => {
  const samples = [{ at: 10, cpuMs: 1, intervalMs: 20 }];
  assert.deepEqual(fpsHistory(samples, 5000, false), fpsHistory(samples, 10000, false));
  assert.equal(fpsHistory(samples, 10000, true).at(-1), null);
  assert.ok(fpsHistory([], 10000, true).every((fps) => fps === null));
  assert.equal(fpsHistory([{ at: 10, cpuMs: 1, intervalMs: null }], 10, true).at(-1), null);
});

test('sparkline breaks across missing samples and scales without clipping high FPS', () => {
  const graph = fpsSparkline([60, 120, null, 240, 200], 60);
  assert.equal(graph.paths.length, 2);
  assert.ok(graph.ceiling > 240);
  assert.ok(graph.targetY > 2 && graph.targetY < 18);
  assert.ok(graph.paths[0].startsWith('M2.00'));
  assert.ok(graph.paths[1].startsWith('M65.00'));
  assert.deepEqual(fpsSparkline([null, null], null).paths, []);
  assert.equal(fpsSparkline([], null).targetY, null);
});
