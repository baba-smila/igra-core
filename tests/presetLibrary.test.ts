import assert from 'node:assert/strict';
import test from 'node:test';
import { createPresetsDocument } from '../src/runtime/settingsDocument.js';
import {
  PresetConflictError,
  PresetLibrary,
  PresetStorageError,
  type PresetStorage,
} from '../src/runtime/presetLibrary.js';

class MemoryStorage implements PresetStorage {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

const baseline = { speed: 1, nested: { color: 'red', enabled: true }, points: [1, 2] };
const authors = { Blue: { nested: { color: 'blue' } }, Fast: { speed: 2 } };
const document = (presets: Record<string, unknown>, sketch = 'Example') =>
  JSON.stringify(createPresetsDocument(sketch, baseline, presets));
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));

test('author presets, overrides and tombstones persist per sketch without mutating sources', () => {
  const storage = new MemoryStorage();
  const settings = structuredClone(baseline);
  const presets = structuredClone(authors);
  const library = new PresetLibrary('Example', settings, presets, storage);
  settings.speed = 99;
  presets.Blue.nested.color = 'changed';
  const input = { nested: { color: 'purple' } };
  library.save('Blue', input);
  input.nested.color = 'changed';
  library.delete('Fast');
  library.create('New', { points: [9] });
  const returned = library.get('Blue')!;
  (returned.nested as Record<string, unknown>).color = 'changed';
  assert.deepEqual(plain(library.list()), {
    Blue: { nested: { color: 'purple' } },
    New: { points: [9] },
  });

  const reloaded = new PresetLibrary('Example', baseline, authors, storage);
  assert.deepEqual(plain(reloaded.list()), plain(library.list()));
  assert.deepEqual(plain(new PresetLibrary('Other', baseline, authors, storage).list()), authors);
  reloaded.delete('Blue');
  assert.equal(new PresetLibrary('Example', baseline, authors, storage).get('Blue'), undefined);
  reloaded.create('Fast', { speed: 3 });
  assert.deepEqual(plain(reloaded.get('Fast')), { speed: 3 });
});

test('new code presets only appear when no saved session library exists', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  library.create('Local', { speed: 9 });
  const updated = new PresetLibrary('Example', baseline, { ...authors, Later: { speed: 5 } }, storage);
  assert.equal(updated.get('Later'), undefined);
  assert.deepEqual(plain(updated.get('Local')), { speed: 9 });
  assert.ok(new PresetLibrary('Fresh', baseline, { ...authors, Later: { speed: 5 } }, storage).get('Later'));
});

test('rename and delete work atomically for author and local presets', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  library.rename('Blue', 'Sky');
  library.rename('Sky', 'Azure');
  assert.equal(library.get('Blue'), undefined);
  assert.equal(library.get('Sky'), undefined);
  assert.deepEqual(plain(library.get('Azure')), authors.Blue);
  const before = storage.getItem(library.storageKey);
  assert.throws(() => library.rename('Azure', 'Fast'), /already exists/);
  assert.throws(() => library.rename('Missing', 'X'), /not found/);
  assert.throws(() => library.delete('Missing'), /not found/);
  assert.throws(() => library.create('Fast', {}), /already exists/);
  assert.equal(storage.getItem(library.storageKey), before);
  library.delete('Azure');
  assert.equal(library.get('Azure'), undefined);
});

test('author presets can be recovered after local override or deletion', () => {
  const library = new PresetLibrary('Example', baseline, authors, new MemoryStorage());
  library.save('Blue', { speed: 8 });
  library.restoreAuthor('Blue');
  assert.deepEqual(plain(library.get('Blue')), authors.Blue);
  library.delete('Blue');
  library.restoreAuthor('Blue');
  assert.deepEqual(plain(library.get('Blue')), authors.Blue);
  assert.throws(() => library.restoreAuthor('Missing'), /not found/);
});

test('merge import previews conflicts, rechecks them and never changes state on rejection', () => {
  const storage = new MemoryStorage();
  const first = new PresetLibrary('Example', baseline, authors, storage);
  const second = new PresetLibrary('Example', baseline, authors, storage);
  const input = document({ Blue: { nested: { color: 'blue' } }, New: { speed: 4 } });
  assert.deepEqual(first.previewImport(input, 'merge'), []);
  second.save('Blue', { speed: 7 });
  assert.deepEqual(first.previewImport(input, 'merge'), ['Blue']);
  const before = storage.getItem(first.storageKey);
  assert.throws(
    () => first.importDocument(input, 'merge'),
    (error: unknown) => error instanceof PresetConflictError && error.conflicts[0] === 'Blue',
  );
  assert.equal(storage.getItem(first.storageKey), before);
  first.importDocument(input, 'merge', { overwriteConflicts: true });
  assert.deepEqual(plain(first.list()), { ...authors, New: { speed: 4 } });
  assert.deepEqual(plain(JSON.parse(first.exportDocument()).presets), plain(first.list()));
});

test('replace import detects changed and removed presets and masks omitted authors', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  library.create('Extra', { speed: 8 });
  const input = document({ Blue: { speed: 3 }, New: { nested: { enabled: false } } });
  assert.deepEqual(library.previewImport(input, 'replace'), ['Blue', 'Fast', 'Extra']);
  assert.throws(() => library.importDocument(input, 'replace'), PresetConflictError);
  library.importDocument(input, 'replace', { overwriteConflicts: true });
  assert.deepEqual(plain(new PresetLibrary('Example', baseline, authors, storage).list()), {
    Blue: { speed: 3 },
    New: { nested: { enabled: false } },
  });
  const noFastAuthor = new PresetLibrary('Example', baseline, { Blue: authors.Blue }, storage);
  noFastAuthor.importDocument(document({}), 'replace', { overwriteConflicts: true });
  assert.equal(new PresetLibrary('Example', baseline, authors, storage).get('Fast'), undefined);
});

test('import requires explicit consent to revive a tombstoned preset', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  library.delete('Fast');
  const input = document({ Fast: { speed: 2 } });
  assert.deepEqual(library.previewImport(input, 'merge'), ['Fast']);
  assert.throws(() => library.importDocument(input, 'merge'), PresetConflictError);
  assert.equal(library.get('Fast'), undefined);
  library.importDocument(input, 'merge', { overwriteConflicts: true });
  assert.deepEqual(plain(library.get('Fast')), { speed: 2 });
});

test('invalid inputs and stored data are rejected without writes', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  for (const [name, value] of [
    ['Bad', { speed: 'fast' }],
    ['Bad', { nested: { unknown: true } }],
    ['Bad', { points: ['wrong'] }],
    ['Bad', { speed: NaN }],
    ['__proto__', {}],
    ['', {}],
  ] as const) {
    assert.throws(() => library.save(name, value));
  }
  assert.throws(() => library.importDocument(document({}, 'Other'), 'merge'), /different sketch/);
  assert.throws(() => library.importDocument('{', 'merge'), /Invalid presets JSON/);
  assert.throws(() => library.importDocument(document({}), 'bad' as 'merge'), /mode/);
  assert.equal(storage.getItem(library.storageKey), null);
  storage.setItem(library.storageKey, '{');
  assert.throws(() => library.list(), /Invalid preset library JSON/);
  storage.setItem(
    library.storageKey,
    JSON.stringify({
      format: 'igra-preset-library',
      version: 1,
      sketch: 'Example',
      overrides: { Blue: { speed: false } },
      deleted: [],
    }),
  );
  assert.throws(() => library.list(), /current settings type/);
  storage.setItem(
    library.storageKey,
    JSON.stringify({
      format: 'igra-preset-library',
      version: 1,
      sketch: 'Example',
      overrides: { Blue: {} },
      deleted: ['Blue'],
    }),
  );
  assert.throws(() => library.list(), /Invalid deleted preset/);
});

test('storage read and write failures are explicit and cannot update in-memory state', () => {
  const storage = new MemoryStorage();
  const library = new PresetLibrary('Example', baseline, authors, storage);
  const failure = new Error('denied');
  const brokenRead: PresetStorage = {
    getItem() {
      throw failure;
    },
    setItem() {},
  };
  const unreadable = new PresetLibrary('Example', baseline, authors, brokenRead);
  assert.throws(
    () => unreadable.list(),
    (error: unknown) =>
      error instanceof PresetStorageError && error.cause === failure && /read/.test(error.message),
  );
  const brokenWrite: PresetStorage = {
    getItem: (key) => storage.getItem(key),
    setItem() {
      throw failure;
    },
  };
  const unwritable = new PresetLibrary('Example', baseline, authors, brokenWrite);
  assert.throws(
    () => unwritable.save('Blue', { speed: 5 }),
    (error: unknown) =>
      error instanceof PresetStorageError && error.cause === failure && /write/.test(error.message),
  );
  assert.deepEqual(plain(unwritable.list()), plain(library.list()));
});
