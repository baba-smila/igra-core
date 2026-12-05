import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { importDefless, importTS } from '../src/execute/module.js';

test('config imports resolve relative paths and escape URL-sensitive filenames', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'igra-config-test-'));
  try {
    const tsConfig = join(directory, 'config with # hash.ts');
    await writeFile(tsConfig, 'export default { port: 1347 };');
    const loaded = await importTS(relative(process.cwd(), tsConfig), true);
    assert.equal(loaded.default.port, 1347);

    const jsConfig = join(directory, 'config with # hash.mjs');
    await writeFile(jsConfig, 'export default { mainSketch: "body-recognition" };');
    const js = await importDefless(jsConfig, true);
    assert.equal(js.default.mainSketch, 'body-recognition');
  } finally {
    await rm(directory, { recursive: true });
  }
});
