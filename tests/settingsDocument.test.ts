import assert from 'node:assert/strict';
import test from 'node:test';
import { createSettingsDocument, parseSettingsDocument } from '../src/runtime/settingsDocument.js';

const baseline = { speed: 1, nested: { color: 'red', enabled: true }, points: [1, 2] };

test('settings documents round-trip and do not retain references', () => {
  const preset = { nested: { color: 'blue' }, points: [3] };
  const document = createSettingsDocument('Example', baseline, { Blue: preset });
  preset.nested.color = 'green';
  const loaded = parseSettingsDocument(JSON.stringify(document), 'Example', baseline);
  assert.equal(loaded.presets.Blue.nested['color'], 'blue');
  assert.deepEqual(loaded.settings.points, [1, 2]);
});

test('settings documents reject mismatched sketches, fields and types', () => {
  const document = createSettingsDocument('Example', baseline, {});
  assert.throws(
    () => parseSettingsDocument(JSON.stringify(document), 'Other', baseline),
    /different sketch/,
  );
  assert.throws(
    () =>
      parseSettingsDocument(
        JSON.stringify({ ...document, settings: { extra: 1 } }),
        'Example',
        baseline,
      ),
    /not in this sketch/,
  );
  assert.throws(
    () =>
      parseSettingsDocument(
        JSON.stringify({ ...document, settings: { speed: 'fast' } }),
        'Example',
        baseline,
      ),
    /current settings type/,
  );
});

test('settings documents reject values that JSON would silently lose', () => {
  assert.throws(
    () => createSettingsDocument('Example', { value: undefined }, {}),
    /JSON-compatible/,
  );
  assert.throws(() => createSettingsDocument('Example', { value: NaN }, {}), /JSON-compatible/);
  assert.throws(() => createSettingsDocument('Example', { value: new Date() }, {}), /plain object/);
  const circular: { self?: unknown } = {};
  circular.self = circular;
  assert.throws(() => createSettingsDocument('Example', circular, {}), /circular/);
  assert.throws(
    () =>
      parseSettingsDocument(
        '{"format":"igra-settings","version":1,"sketch":"Example","settings":{"__proto__":{}},"presets":{}}',
        'Example',
        baseline,
      ),
    /not allowed/,
  );
});

test('presets are validated as partial settings with replacement arrays', () => {
  assert.throws(
    () => createSettingsDocument('Example', baseline, { Bad: { speed: false } }),
    /current settings type/,
  );
  assert.throws(
    () => createSettingsDocument('Example', baseline, { Bad: { missing: 1 } }),
    /not in this sketch/,
  );
  const document = createSettingsDocument('Example', baseline, { Valid: { points: [9] } });
  assert.deepEqual(document.presets.Valid.points, [9]);
});

test('presets are checked against the baseline even when the file has partial settings', () => {
  const document = createSettingsDocument('Example', baseline, {
    Blue: { nested: { color: 'blue' } },
  });
  document.settings = { speed: 2 };
  const loaded = parseSettingsDocument(JSON.stringify(document), 'Example', baseline);
  assert.equal(loaded.settings.speed, 2);
  assert.ok(loaded.presets.Blue.nested);
});
