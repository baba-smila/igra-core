import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPageSize,
  convertPageSize,
  matchingPageSize,
} from '../src/runtime/ui/dialogs/pageSize.js';

test('paper sizes honor orientation, physical units and resolution', () => {
  const portrait = applyPageSize(
    { units: 'mm', orientation: 'portrait', pixelsPerInch: 300 },
    'a1',
  );
  assert.equal(portrait.width, 594);
  assert.equal(portrait.height, 841);
  assert.equal(matchingPageSize(portrait), 'a1');
  const landscape = applyPageSize(
    { units: 'px', orientation: 'landscape', pixelsPerInch: 300 },
    'a4',
  );
  assert.equal(landscape.width, 3508);
  assert.equal(landscape.height, 2480);
});

test('unit conversion preserves dimensions and bleed and rejects invalid resolution', () => {
  const mm = convertPageSize(
    { width: 300, height: 600, bleed: 30, units: 'px', pixelsPerInch: 300 },
    'mm',
  );
  assert.equal(mm.width, 25.4);
  assert.equal(mm.height, 50.8);
  assert.equal(mm.bleed, 2.54);
  const pixels = convertPageSize(mm, 'px');
  assert.equal(pixels.width, 300);
  assert.equal(pixels.height, 600);
  assert.equal(pixels.bleed, 30);
  assert.throws(() => convertPageSize({ pixelsPerInch: 0 }, 'cm'), /Resolution/);
});
