import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { createServer } from 'vite';
import vueJsx from '@vitejs/plugin-vue-jsx';

const chrome =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

test(
  'SVG capture mirrors actual 2D calls in a browser',
  { skip: !existsSync(chrome) },
  async () => {
    const profile = path.resolve('node_modules', `.svg-test-${randomUUID()}`);
    await mkdir(profile);
    const server = await createServer({
      configFile: false,
      root: process.cwd(),
      cacheDir: path.resolve('node_modules', '.vite-svg-test'),
      plugins: [vueJsx()],
      define: { ASSETS: '{}', CONFIG: '{}', DEFAULTS: '{}' },
      server: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    });
    try {
      await server.listen();
      const address = server.httpServer.address();
      if (!address || typeof address === 'string') throw new Error('No Vite address');
      const url = `http://127.0.0.1:${address.port}/tests/svg.browser.html`;
      const output = await new Promise<string>((resolve, reject) => {
        const child = spawn(
          chrome,
          [
            '--headless',
            '--disable-gpu',
            '--no-first-run',
            '--no-default-browser-check',
            `--user-data-dir=${profile}`,
            '--virtual-time-budget=10000',
            '--dump-dom',
            url,
          ],
          { env: { ...process.env, TMP: profile, TEMP: profile } },
        );
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (data) => {
          stdout += data;
        });
        child.stderr.on('data', (data) => {
          stderr += data;
        });
        child.on('error', reject);
        child.on('close', (code) => (code === 0 ? resolve(stdout) : reject(new Error(stderr))));
      });
      assert.match(
        output,
        /SVG_TEST_PASSED/,
        output.match(/SVG_TEST_FAILED:[\s\S]*?<\/body>/)?.[0] || 'Browser fixture did not finish',
      );
    } finally {
      await server.close();
      await rm(profile, { recursive: true, force: true });
    }
  },
);
