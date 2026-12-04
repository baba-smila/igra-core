import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeSettings, replaceSettings } from '../src/runtime/settingsOperations.js';

test('partial settings replace arrays and preserve unrelated values', () => {
  const source = { nested: { first: 1, second: 2 }, values: [1, 2, 3] };
  const merged = mergeSettings(source, { nested: { first: 9 }, values: [4] });
  assert.deepEqual(merged, { nested: { first: 9, second: 2 }, values: [4] });
  assert.deepEqual(source.values, [1, 2, 3]);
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
