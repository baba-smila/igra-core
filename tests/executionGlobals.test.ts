import assert from 'node:assert/strict';
import test from 'node:test';
import { ExecutionContext } from '../src/execute/ExecutionContext.js';

test('minimal projects always define the browser globals', async () => {
  const context = new ExecutionContext();
  const define = { ASSETS: { stale: true }, DEFAULTS: { stale: true }, CONFIG: {} };
  const baseConfig = { defaults: undefined };
  Object.assign(context, {
    config: { viteOptions: { define } },
    baseConfig,
    paths: { project: {} },
  });

  await context.setEnvVars();

  assert.deepEqual(define.ASSETS, {});
  assert.deepEqual(define.DEFAULTS, {});
  assert.equal(define.CONFIG, baseConfig);
});
