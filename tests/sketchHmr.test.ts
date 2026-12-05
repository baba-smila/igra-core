import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import type { InlineConfig } from '../src/config/Config.js';
import { configureVite } from '../src/execute/vite.js';

const coreRoot = fileURLToPath(new URL('..', import.meta.url));
const entry = path.join(coreRoot, 'fixture.ts');

test('core source bypasses dependency prebundling without dropping existing exclusions', () => {
  const config: InlineConfig = {
    viteOptions: {
      root: coreRoot,
      plugins: [],
      optimizeDeps: { exclude: ['existing'], include: ['existing-dependency'] },
    },
  };
  configureVite({
    config,
    core: {
      root: coreRoot,
      modules: path.join(coreRoot, 'node_modules'),
      assets: path.join(coreRoot, 'assets'),
      index: path.join(coreRoot, 'src', 'index.html'),
    },
    project: { root: coreRoot },
    sketches: { fixture: entry },
    onConfigResolved() {},
    addServerOutgoingHeaders() {},
  });
  assert.deepEqual(config.viteOptions.optimizeDeps.exclude, ['existing', '@igrajs/core']);
  assert.ok(config.viteOptions.optimizeDeps.include.includes('existing-dependency'));
  assert.ok(config.viteOptions.optimizeDeps.include.includes('@igrajs/core > tone'));
  assert.ok(config.viteOptions.optimizeDeps.include.includes('@igrajs/core > lodash'));
});

function transformEntry(code: string, id = entry) {
  const config: InlineConfig = {
    viteOptions: { root: coreRoot, plugins: [] },
  };
  configureVite({
    config,
    core: {
      root: coreRoot,
      modules: path.join(coreRoot, 'node_modules'),
      assets: path.join(coreRoot, 'assets'),
      index: path.join(coreRoot, 'src', 'index.html'),
    },
    project: { root: coreRoot },
    sketches: { fixture: entry },
    onConfigResolved() {},
    addServerOutgoingHeaders() {},
  });
  const plugin = config.viteOptions.plugins.find(
    (item) => item && typeof item === 'object' && 'name' in item && item.name === 'sketch-arg-hmr',
  );
  assert.ok(plugin && typeof plugin === 'object' && 'transform' in plugin && plugin.transform);
  const transform =
    typeof plugin.transform === 'function' ? plugin.transform : plugin.transform.handler;
  return Reflect.apply(transform, {}, [code, id]) as { code: string } | undefined;
}

test('sketch entries boot once per page and use HMR on later evaluations', () => {
  const result = transformEntry('sketch({ name: "fixture" }, () => {});');
  assert.ok(result);
  const code = result.code.replaceAll('import.meta.hot', 'hot');
  const calls: string[] = [];
  const hot = { data: {}, accept: () => calls.push('accept') };
  const globals = {
    hot,
    sketch: () => calls.push('boot'),
    window: { UPDATE_SKETCH_HMR: () => calls.push('update') },
  };

  runInNewContext(code, globals);
  runInNewContext(code, globals);
  assert.deepEqual(calls, ['boot', 'accept', 'update', 'accept']);

  runInNewContext(code, { ...globals, hot: { data: {}, accept: hot.accept } });
  assert.deepEqual(calls, ['boot', 'accept', 'update', 'accept', 'boot', 'accept']);
});

test('a failed initial evaluation is not marked as loaded', () => {
  const result = transformEntry('sketch({}, () => {});');
  assert.ok(result);
  const hot = { data: {}, accept: () => {} };
  assert.throws(() =>
    runInNewContext(result.code.replaceAll('import.meta.hot', 'hot'), {
      hot,
      sketch: () => {
        throw new Error('initialization failed');
      },
      window: {},
    }),
  );
  assert.deepEqual(hot.data, {});
});

test('other modules are ignored and entries without a sketch call still accept HMR', () => {
  assert.equal(transformEntry('sketch({}, () => {});', path.join(coreRoot, 'other.ts')), undefined);
  const result = transformEntry('const value = 1;');
  assert.ok(result);
  assert.ok(result.code.includes('const value = 1;'));
  assert.ok(result.code.includes('import.meta.hot.accept()'));
});
