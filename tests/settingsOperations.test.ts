import assert from 'node:assert/strict';
import test from 'node:test';
import {
  changedSettingsPaths,
  mergeSettings,
  replaceSettings,
  settingsDifference,
} from '../src/runtime/settingsOperations.js';

test('preset differences contain only changed leaves and whole arrays', () => {
  const baseline = { nested: { a: 1, b: 2 }, values: [1, 2], same: true };
  const current = { nested: { a: 7, b: 2 }, values: [3], same: true };
  assert.deepEqual(JSON.parse(JSON.stringify(settingsDifference(baseline, current))), { nested: { a: 7 }, values: [3] });
  assert.throws(() => settingsDifference(baseline, { nested: { a: 1 }, values: [1, 2], same: true }), /deleted setting/);
  assert.throws(() => settingsDifference(baseline, { ...baseline, extra: 1 }), /new setting/);
});

test('partial settings replace arrays and preserve unrelated values', () => {
  const source = { nested: { first: 1, second: 2 }, values: [1, 2, 3] };
  const merged = mergeSettings(source, { nested: { first: 9 }, values: [4] });
  assert.deepEqual(merged, { nested: { first: 9, second: 2 }, values: [4] });
  assert.deepEqual(source.values, [1, 2, 3]);
});

test('changed paths identify nested edits and treat arrays as whole settings', () => {
  assert.deepEqual(
    changedSettingsPaths(
      { dimensions: { width: 10, height: 20 }, values: [1, 2], same: true },
      { dimensions: { width: 15, height: 20 }, values: [1], same: true },
    ),
    ['dimensions.width', 'values'],
  );
});

test('replacement retains nested references and removes obsolete fields', () => {
  const target: Record<string, unknown> = { nested: { old: 1 }, values: [1, 2], obsolete: true };
  const nested = target.nested;
  const values = target.values;
  replaceSettings(target, { nested: { next: 2 }, values: [9] });
  assert.equal(target.nested, nested);
  assert.equal(target.values, values);
  assert.deepEqual(target, { nested: { next: 2 }, values: [9] });
});
