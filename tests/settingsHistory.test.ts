import assert from 'node:assert/strict';
import test from 'node:test';
import { SettingsHistory, type HistoryStorage } from '../src/runtime/settingsHistory.js';

class MemoryStorage implements HistoryStorage {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

test('records independent transactions and preserves unrelated changes on undo and redo', () => {
  const storage = new MemoryStorage();
  const baseline = { nested: { speed: 1, color: 'red' }, points: [1, 2], tick: 0 };
  const history = new SettingsHistory('one', baseline, storage);
  const after = { ...baseline, nested: { ...baseline.nested, speed: 2 } };
  assert.equal(history.record(baseline, after), true);
  after.nested.speed = 99;
  const undo = history.undo({ nested: { speed: 2, color: 'blue' }, points: [3], tick: 7 });
  assert.deepEqual(undo, {
    status: 'applied',
    settings: { nested: { speed: 1, color: 'blue' }, points: [3], tick: 7 },
  });
  assert.equal(history.undoCount, 0);
  assert.equal(history.redoCount, 1);
  assert.deepEqual(history.redo({ nested: { speed: 1, color: 'green' }, points: [4], tick: 8 }), {
    status: 'applied',
    settings: { nested: { speed: 2, color: 'green' }, points: [4], tick: 8 },
  });
});

test('detects conflicts without modifying input, history, or storage; force is explicit', () => {
  const storage = new MemoryStorage();
  const history = new SettingsHistory('one', { value: 1 }, storage);
  history.record({ value: 1 }, { value: 2 });
  const saved = storage.getItem(history.key);
  const current = { value: 3, other: 9 };
  assert.deepEqual(history.undo(current), {
    status: 'conflict',
    conflicts: [
      {
        path: ['value'],
        expected: { exists: true, value: 2 },
        actual: { exists: true, value: 3 },
        desired: { exists: true, value: 1 },
      },
    ],
  });
  assert.deepEqual(current, { value: 3, other: 9 });
  assert.equal(storage.getItem(history.key), saved);
  assert.equal(history.undoCount, 1);
  assert.deepEqual(history.undo(current, true), {
    status: 'applied',
    settings: { value: 1, other: 9 },
  });
  assert.deepEqual(history.redo({ value: 4, other: 10 }).status, 'conflict');
});

test('detects missing ancestors even for absent expected leaves', () => {
  const history = new SettingsHistory('one', { nested: { child: 1 } }, new MemoryStorage());
  history.record({ nested: { child: 1 } }, { nested: {} });
  const conflict = history.undo({ nested: 10 });
  assert.equal(conflict.status, 'conflict');
  if (conflict.status === 'conflict') {
    assert.deepEqual(conflict.conflicts[0].blockedBy, {
      path: ['nested'],
      actual: { exists: true, value: 10 },
    });
  }
  assert.deepEqual(history.undo({ nested: 10 }, true), {
    status: 'applied',
    settings: { nested: { child: 1 } },
  });
});

test('handles additions, deletions, arrays, and multi-field transactions atomically', () => {
  const history = new SettingsHistory('one', { a: 1, list: [1, 2] }, new MemoryStorage());
  history.record({ a: 1, list: [1, 2] }, { list: [3], b: false });
  const conflict = history.undo({ list: [3, 4], b: false, extra: true });
  assert.equal(conflict.status, 'conflict');
  assert.equal(history.undoCount, 1);
  assert.deepEqual(history.undo({ list: [3], b: false, extra: true }), {
    status: 'applied',
    settings: { a: 1, list: [1, 2], extra: true },
  });
});

test('persists per sketch and reports stale baseline until explicitly reset', () => {
  const storage = new MemoryStorage();
  const first = new SettingsHistory('one', { a: 1, b: 2 }, storage);
  first.record({ a: 1, b: 2 }, { a: 2, b: 2 });
  const loaded = new SettingsHistory('one', { b: 2, a: 1 }, storage);
  assert.equal(loaded.loadStatus, 'loaded');
  assert.equal(loaded.undoCount, 1);
  assert.equal(new SettingsHistory('two', { a: 1 }, storage).undoCount, 0);
  const stale = new SettingsHistory('one', { a: 3, b: 2 }, storage);
  assert.equal(stale.loadStatus, 'stale');
  assert.throws(() => stale.undo({ a: 2, b: 2 }), /stale/);
  assert.equal(new SettingsHistory('one', { a: 1, b: 2 }, storage).undoCount, 1);
  stale.reset();
  assert.equal(new SettingsHistory('one', { a: 3, b: 2 }, storage).undoCount, 0);
});

test('caps history at 100, clears redo only for a new nonempty transaction', () => {
  const history = new SettingsHistory('one', { n: 0 }, new MemoryStorage());
  for (let n = 0; n < 105; n++) history.record({ n }, { n: n + 1 });
  assert.equal(history.undoCount, 100);
  assert.deepEqual(history.undo({ n: 105 }), { status: 'applied', settings: { n: 104 } });
  assert.equal(history.record({ n: 104 }, { n: 104 }), false);
  assert.equal(history.redoCount, 1);
  history.record({ n: 104 }, { n: 200 });
  assert.equal(history.redoCount, 0);
  let current = { n: 200 };
  let count = 0;
  while (true) {
    const result = history.undo(current);
    if (result.status !== 'applied') break;
    current = result.settings as { n: number };
    count++;
  }
  assert.equal(count, 100);
  assert.equal(current.n, 5);
});

test('rejects invalid data and protects against storage failures and concurrent writers', () => {
  const storage = new MemoryStorage();
  const history = new SettingsHistory('one', { n: 1 }, storage);
  assert.throws(() => history.record({ n: 1 }, { n: NaN }), /JSON/);
  assert.throws(() => history.record({ n: 1 }, { n: new Date() }), /plain objects/);
  assert.throws(() => history.record({ n: 1 }, JSON.parse('{"__proto__":{}}')), /key/);
  assert.throws(() => history.record({ n: 1 }, { n: Array(2) }), /array/);
  const other = new SettingsHistory('one', { n: 1 }, storage);
  other.record({ n: 1 }, { n: 2 });
  assert.throws(() => history.record({ n: 1 }, { n: 3 }), /changed in storage/);
  assert.equal(history.undoCount, 0);
  const failing: HistoryStorage = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota');
    },
  };
  const failed = new SettingsHistory('one', { n: 1 }, failing);
  assert.throws(() => failed.record({ n: 1 }, { n: 2 }), /quota/);
  assert.equal(failed.undoCount, 0);
  storage.setItem(other.key, '{"format":"bad"}');
  assert.throws(() => new SettingsHistory('one', { n: 1 }, storage), /Invalid/);
});
