import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SketchPaths } from '../src/types/sketch/SketchPaths.js';
import type { SketchPaneBindings } from '../src/runtime/sketchpane/SketchPane.options.js';

test('binding patterns compose from general to specific', () => {
  const paths = new SketchPaths({
    bindings: {
      'layer.opacity': { max: 2 },
      '*opacity': { min: 0, max: 1, step: 0.01 },
    },
  });
  assert.deepEqual(paths.getPathBindingParams('layer.opacity'), {
    min: 0,
    max: 2,
    step: 0.01,
  });
});

test('preventInherit resets ancestors but propagates branch parameters', () => {
  const paths = new SketchPaths({
    bindings: {
      layer: {
        min: 0,
        max: 10,
        normal: { value: { step: 1 } },
        signed: { preventInherit: true, step: 0.1, value: { min: -2 } },
      },
    },
  });
  assert.deepEqual(paths.getPathBindingParams('layer.normal.value'), {
    min: 0,
    max: 10,
    step: 1,
  });
  assert.deepEqual(paths.getPathBindingParams('layer.signed.value'), {
    min: -2,
    step: 0.1,
  });
  assert.equal(paths.getPathBindingParams('layer.signed').preventInherit, undefined);
});

test('object-valued native parameters are not flattened into settings paths', () => {
  const paths = new SketchPaths({
    bindings: {
      tint: { color: { type: 'float', alpha: true }, expanded: true },
      position: { x: { step: 0.01 }, y: { min: -10 } },
      equation: { textarea: true, rows: 5 },
    },
  });
  assert.deepEqual(paths.getPathBindingParams('tint'), {
    color: { type: 'float', alpha: true },
    expanded: true,
  });
  assert.deepEqual(
    paths.getPathBindingParams('tint.color.type'),
    paths.getPathBindingParams('tint'),
  );
  assert.deepEqual(paths.getPathBindingParams('position').x, { step: 0.01 });
  assert.equal(paths.getPathBindingParams('position.x').step, 0.01);
  assert.deepEqual(paths.getPathBindingParams('equation'), { textarea: true, rows: 5 });
});

test('settings named after binding parameters still accept binding metadata', () => {
  const paths = new SketchPaths({
    bindings: {
      label: { view: 'text' },
      color: { color: { type: 'float' } },
      settings: { step: { step: 0.1 }, label: { view: 'text' } },
    },
  });
  assert.deepEqual(paths.getPathBindingParams('label'), { view: 'text' });
  assert.deepEqual(paths.getPathBindingParams('color'), { color: { type: 'float' } });
  assert.deepEqual(paths.getPathBindingParams('settings.step'), { step: 0.1 });
  assert.deepEqual(paths.getPathBindingParams('settings.label'), { view: 'text' });
});

test('parameters inherit into settings paths absent from the binding configuration', () => {
  const paths = new SketchPaths({
    bindings: {
      group: {
        step: 0.5,
        signed: { preventInherit: true },
      },
      '*speed': { step: 0.01 },
    },
  });
  assert.equal(paths.getPathBindingParams('group.unknown').step, 0.5);
  assert.equal(paths.getPathBindingParams('group.signed.unknown'), null);
  assert.equal(paths.getPathBindingParams('group.speed').step, 0.01);
  assert.equal(paths.getPathBindingParams('group.signed.speed').step, 0.01);
});

test('typed object bindings can mix parent metadata and settings named label', () => {
  const bindings: SketchPaneBindings<{ layer: { label: string; value: number } }> = {
    layer: { min: -1, label: { view: 'text' }, value: { step: 0.25 } },
  };
  const paths = new SketchPaths({ bindings });
  assert.deepEqual(paths.getPathBindingParams('layer.value'), { min: -1, step: 0.25 });
  assert.deepEqual(paths.getPathBindingParams('layer.label'), { min: -1, view: 'text' });
});
