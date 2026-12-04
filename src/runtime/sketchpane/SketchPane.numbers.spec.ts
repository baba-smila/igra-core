import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inferNumberParams } from './SketchPane.numbers.js';

test('numeric inference respects precision, scientific notation, and semantic tokens', () => {
  const cases: [string, number, number][] = [
    ['count', 12, 1],
    ['speed', 1, 0.01],
    ['speed', 0, 0.01],
    ['value', 12, 1],
    ['value', -12, 1],
    ['value', 0.125, 0.001],
    ['value', 0.000001, 0.000001],
    ['value', -1.25e-8, 1e-10],
    ['value', 1e-20, 1e-20],
    ['value', 0.1 + 0.2, 0.01],
    ['value', Number.MIN_VALUE, Number.MIN_VALUE],
    ['particleCount', 1.25, 0.01],
    ['frameCount', 12, 1],
    ['timeScale', 1, 0.01],
    ['animation.speed.0', 1, 0.01],
    ['discount', 2, 1],
  ];
  for (const [path, value, step] of cases) {
    const params = inferNumberParams(value, path);
    assert.equal(params.step, step, `${path}: ${value}`);
    assert.equal(params.min, undefined);
    assert.equal(params.max, undefined);
    if (value !== 0) assert.notEqual(Number(params.format(value)), 0, `${value}`);
  }
});

test('numeric formatter does not hide tiny values or expose binary noise', () => {
  assert.equal(inferNumberParams(1e-20, 'value').format(1e-20), '1e-20');
  assert.equal(inferNumberParams(0.1 + 0.2, 'value').format(0.1 + 0.2), '0.3');
  assert.throws(() => inferNumberParams(NaN, 'value'), /Non-finite number/);
  assert.throws(() => inferNumberParams(Infinity, 'value'), /Non-finite number/);
});
