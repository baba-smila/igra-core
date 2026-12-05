import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createBuildFingerprint } from '../src/execute/buildFingerprint.js';

test('build fingerprint changes with scoped source inputs', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-build-fingerprint-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  const source = join(root, 'src');
  await mkdir(source);
  const input = join(source, 'main.ts');
  await writeFile(input, 'export const value = 1;');

  const before = createBuildFingerprint([source]);
  await writeFile(input, 'export const value = 22;');
  const after = createBuildFingerprint([source]);

  assert.notEqual(after, before);
});

test('build fingerprint ignores output and dependency trees', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-build-fingerprint-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  const source = join(root, 'src');
  const output = join(root, 'dist');
  const dependencies = join(root, 'node_modules');
  await Promise.all([mkdir(source), mkdir(output), mkdir(dependencies)]);
  await writeFile(join(source, 'main.ts'), 'export const value = 1;');

  const before = createBuildFingerprint([source], [output, dependencies]);
  await Promise.all([
    writeFile(join(output, 'index.html'), 'built'),
    writeFile(join(dependencies, 'package.js'), 'dependency'),
  ]);
  const after = createBuildFingerprint([source], [output, dependencies]);

  assert.equal(after, before);
});

test('build fingerprint changes when effective build values change', async () => {
  assert.notEqual(createBuildFingerprint([], [], ['/']), createBuildFingerprint([], [], ['/art/']));
});
