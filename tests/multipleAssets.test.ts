import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  copyWithResolvedSymlinks,
  readSymlink,
} from '../src/execute/multipleAssets/utils/copyWithResolvedSymlinks.js';

test('asset copying rejects when a source cannot be read', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'igra-assets-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  await assert.rejects(
    copyWithResolvedSymlinks(join(directory, 'missing'), join(directory, 'output')),
    { code: 'ENOENT' },
  );
});

test('symlink reads reject when the link cannot be read', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'igra-assets-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  await assert.rejects(readSymlink(join(directory, 'missing')), { code: 'ENOENT' });
});
