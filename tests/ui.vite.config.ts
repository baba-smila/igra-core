import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';

export default defineConfig({
  cacheDir: 'node_modules/.vite-ui-fixture',
  optimizeDeps: { entries: ['tests/ui.browser.ts', 'tests/ui.runtime.ts'] },
  plugins: [vue(), vueJsx()],
});
