import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { build } from 'vite';
import { transformFile } from '@swc/core';
import { configureVite } from '../src/execute/vite.js';
import type { InlineConfig } from '../src/config/Config.js';

const coreRoot = fileURLToPath(new URL('..', import.meta.url));

function setup(root: string, alias: NonNullable<InlineConfig['viteOptions']>['resolve']['alias']) {
  const config: InlineConfig = {
    viteOptions: {
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [],
      resolve: { alias, dedupe: ['custom-runtime'] },
      server: { fs: { allow: ['existing-allowed-root'] } },
      build: { write: false },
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
    project: { root },
    sketches: { fixture: path.join(root, 'main.ts') },
    onConfigResolved() {},
    addServerOutgoingHeaders() {},
  });
  return config.viteOptions;
}

test('Vue setup preserves custom aliases, deduplication and filesystem roots', () => {
  for (const aliases of [
    { custom: 'custom-path' },
    [{ find: 'custom', replacement: 'custom-path' }],
  ]) {
    const config = setup(coreRoot, aliases);
    assert.ok(Array.isArray(config.resolve.alias));
    assert.deepEqual(config.resolve.alias[0], { find: 'custom', replacement: 'custom-path' });
    const vueAlias = config.resolve.alias[1];
    assert.ok(vueAlias.find instanceof RegExp);
    assert.ok(vueAlias.find.test('vue'));
    assert.ok(!vueAlias.find.test('vue/server-renderer'));
    assert.deepEqual(config.resolve.dedupe, ['custom-runtime', 'vue']);
    assert.ok(config.server.fs.allow.includes('existing-allowed-root'));
    assert.ok(config.server.fs.allow.includes(coreRoot));
    const pluginNames = config.plugins
      .flat()
      .map((plugin) => plugin && 'name' in plugin && plugin.name);
    assert.ok(pluginNames.includes('vite:vue'));
    assert.ok(pluginNames.includes('vite:vue-jsx'));
    assert.ok(!pluginNames.some((name) => typeof name === 'string' && name.includes('react')));
  }
});

test('core builds Vue SFCs, TSX and SCSS without a project Vue installation', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'igra-vue-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await Promise.all([
    writeFile(
      path.join(root, 'App.vue'),
      `
      <script setup lang="ts">
      import { ref } from 'vue';
      const count = ref(0);
      </script>
      <template><button @click="count++">Vue SFC fixture {{ count }}</button></template>
    `,
    ),
    writeFile(
      path.join(root, 'Counter.tsx'),
      `
      import { defineComponent, ref } from 'vue';
      import './style.scss';
      export default defineComponent(() => {
        const count = ref(0);
        return () => <button class="tsx-fixture" onClick={() => count.value++}>
          Vue TSX fixture {count.value}
        </button>;
      });
    `,
    ),
    writeFile(path.join(root, 'style.scss'), '$ink: #123456; .tsx-fixture { color: $ink; }'),
    writeFile(
      path.join(root, 'main.ts'),
      `
      import { createApp } from 'vue';
      import App from './App.vue';
      import Counter from './Counter';
      createApp(App).mount('#root');
      createApp(Counter).mount('#counter');
    `,
    ),
  ]);
  const result = await build(setup(root, {}));
  assert.ok(!Array.isArray(result) && 'output' in result);
  const chunks = result.output.filter((item) => item.type === 'chunk');
  assert.ok(chunks.some((chunk) => chunk.code.includes('Vue SFC fixture')));
  assert.ok(chunks.some((chunk) => chunk.code.includes('Vue TSX fixture')));
  assert.ok(
    result.output.some(
      (item) =>
        item.type === 'asset' &&
        item.fileName.endsWith('.css') &&
        String(item.source).includes('.tsx-fixture'),
    ),
  );
  const html = result.output.find((item) => item.fileName === 'fixture/index.html');
  assert.ok(html && html.type === 'asset');
  assert.ok(String(html.source).includes('igra-ui'));
  assert.ok(!String(html.source).includes('message-bar'));
});

test('SWC compiles shell TSX using Vue rather than React', async () => {
  const { code } = await transformFile(
    path.join(coreRoot, 'src', 'runtime', 'ui', 'vue', 'Shell.tsx'),
  );
  assert.ok(code.includes('vue/jsx-runtime'));
  assert.ok(!code.includes('react/jsx-runtime'));
  assert.ok(!code.includes('<MenuBar'));
});
