import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SketchPaths } from './SketchPaths.js';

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
  assert.equal(paths.getPathBindingParams('tint.color.type'), null);
  assert.deepEqual(paths.getPathBindingParams('position').x, { step: 0.01 });
  assert.equal(paths.getPathBindingParams('position.x').step, 0.01);
  assert.deepEqual(paths.getPathBindingParams('equation'), { textarea: true, rows: 5 });
});
