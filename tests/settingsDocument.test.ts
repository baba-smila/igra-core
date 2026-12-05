import assert from 'node:assert/strict';
import test from 'node:test';
import { createSettingsDocument, parseSettingsDocument, createPresetsDocument, parsePresetsDocument } from '../src/runtime/settingsDocument.js';

const baseline = { speed: 1, nested: { color: 'red', enabled: true }, points: [1, 2] };

test('settings and presets use separate, validated document formats', () => {
  const settings = createSettingsDocument('Example', baseline);
  const preset = { nested: { color: 'blue' }, points: [3] };
  const presets = createPresetsDocument('Example', baseline, { Blue: preset });
  preset.nested.color = 'green';
  assert.equal('presets' in settings, false);
  assert.equal('settings' in presets, false);
  assert.equal(parsePresetsDocument(JSON.stringify(presets), 'Example', baseline).presets.Blue.nested['color'], 'blue');
  assert.deepEqual(parseSettingsDocument(JSON.stringify(settings), 'Example', baseline).settings.points, [1, 2]);
  assert.throws(() => parseSettingsDocument(JSON.stringify(presets), 'Example', baseline), /format/);
  assert.throws(() => parsePresetsDocument(JSON.stringify(settings), 'Example', baseline), /format/);
  assert.throws(() => parsePresetsDocument(JSON.stringify({ ...presets, settings: baseline }), 'Example', baseline), /must not contain settings/);
  assert.throws(() => parsePresetsDocument(JSON.stringify(presets), 'Other', baseline), /different sketch/);
});

test('settings reject mismatched sketches, fields, and types', () => {
  const document = createSettingsDocument('Example', baseline);
  assert.throws(() => parseSettingsDocument(JSON.stringify(document), 'Other', baseline), /different sketch/);
  assert.throws(() => parseSettingsDocument(JSON.stringify({ ...document, settings: { extra: 1 } }), 'Example', baseline), /not in this sketch/);
  assert.throws(() => parseSettingsDocument(JSON.stringify({ ...document, settings: { speed: 'fast' } }), 'Example', baseline), /current settings type/);
});

test('documents reject values that JSON would silently lose', () => {
  assert.throws(() => createSettingsDocument('Example', { value: undefined }), /JSON-compatible/);
  assert.throws(() => createSettingsDocument('Example', { value: NaN }), /JSON-compatible/);
  assert.throws(() => createSettingsDocument('Example', { value: new Date() }), /plain object/);
  const circular: { self?: unknown } = {};
  circular.self = circular;
  assert.throws(() => createSettingsDocument('Example', circular), /circular/);
  assert.throws(() => parseSettingsDocument('{"format":"igra-settings","version":1,"sketch":"Example","settings":{"__proto__":{}}}', 'Example', baseline), /not allowed/);
});

test('presets are validated as partial settings with replacement arrays', () => {
  assert.throws(() => createPresetsDocument('Example', baseline, { Bad: { speed: false } }), /current settings type/);
  assert.throws(() => createPresetsDocument('Example', baseline, { Bad: { missing: 1 } }), /not in this sketch/);
  assert.deepEqual(createPresetsDocument('Example', baseline, { Valid: { points: [9] } }).presets.Valid.points, [9]);
});
