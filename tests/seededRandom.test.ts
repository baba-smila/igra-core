import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeededRandom } from '../src/runtime/seededRandom.js';

test('seeded random sequences repeat for the same seed', () => {
  const first = createSeededRandom('artist');
  const second = createSeededRandom('artist');
  const other = createSeededRandom('another');
  const sequence = Array.from({ length: 100 }, first);
  assert.deepEqual(sequence, Array.from({ length: 100 }, second));
  assert.notDeepEqual(sequence, Array.from({ length: 100 }, other));
  assert.ok(sequence.every((value) => value >= 0 && value < 1));
});
