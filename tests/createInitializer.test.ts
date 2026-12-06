import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmod,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';

const coreRoot = fileURLToPath(new URL('..', import.meta.url));
const repositoryRoot = resolve(coreRoot, '..');
const entry = join(coreRoot, 'bin', 'create.js');

test('initializer exposes project-only help and reports argument errors', () => {
  const help = spawnSync(process.execPath, [entry, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /create-igra \[project-name\]/);
  assert.match(help.stdout, /--template/);
  assert.doesNotMatch(help.stdout, /development server/);

  for (const [args, message] of [
    [[], /A project name is required/],
    [['demo', '--language', 'python'], /Unsupported language/],
    [['demo', '--unknown'], /Unknown option/],
    [['one', 'two'], /Unexpected.*argument/i],
  ] as const) {
    const result = spawnSync(process.execPath, [entry, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, message);
  }
});

test('npm create igra forwards options through the packaged wrapper to the generator', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-npm-create-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const modules = join(root, 'node_modules');
  const wrapper = join(modules, 'create-igra');
  await mkdir(wrapper, { recursive: true });
  await cp(join(repositoryRoot, 'create-igra', 'package.json'), join(wrapper, 'package.json'));
  await cp(join(repositoryRoot, 'create-igra', 'bin'), join(wrapper, 'bin'), { recursive: true });
  await mkdir(join(modules, '@igrajs'), { recursive: true });
  await symlink(coreRoot, join(modules, '@igrajs', 'core'), 'junction');
  await symlink(join(repositoryRoot, 'cli'), join(modules, '@igrajs', 'cli'), 'junction');
  await writeFile(
    join(root, 'package.json'),
    JSON.stringify({ private: true, dependencies: { 'create-igra': '1.0.0-alpha.0' } }),
  );

  const bin = join(modules, '.bin');
  await mkdir(bin);
  const wrapperEntry = join(wrapper, 'bin', 'create-igra.js');
  await writeFile(join(bin, 'create-igra.cmd'), `@"${process.execPath}" "${wrapperEntry}" %*\r\n`);
  const posixBin = join(bin, 'create-igra');
  await writeFile(posixBin, `#!/bin/sh\nexec "${process.execPath}" "${wrapperEntry}" "$@"\n`);
  await chmod(posixBin, 0o755);

  const files: Record<string, string> = {};
  async function collectFiles(directory: string, prefix: string): Promise<void> {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      const key = `${prefix}/${item.name}`;
      if (item.isDirectory()) await collectFiles(path, key);
      else files[key] = await readFile(path, 'utf8');
    }
  }
  await collectFiles(join(repositoryRoot, 'templates'), 'templates');
  const preload = join(root, 'fetch.mjs');
  await writeFile(
    preload,
    `const files = ${JSON.stringify(files)};
globalThis.fetch = async (input) => {
  const url = new URL(String(input));
  if (url.hostname === 'registry.npmjs.org') {
    return Response.json({ version: '1.0.0-alpha.0' });
  }
  if (url.hostname === 'api.github.com' && url.pathname.endsWith('/git/trees/main')) {
    return Response.json({ tree: Object.keys(files).map(path => ({ path, type: 'blob' })) });
  }
  const path = decodeURIComponent(url.pathname.slice('/baba-smila/igra-templates/main/'.length));
  if (url.hostname !== 'raw.githubusercontent.com' || !(path in files)) {
    throw new Error('Unexpected template request: ' + url);
  }
  return new Response(files[path]);
};
`,
  );

  for (const [language, template] of [
    ['js', 'default'],
    ['ts', 'audio'],
    ['js', 'body'],
    ['ts', 'audio-body'],
  ]) {
    const name = `${language}-${template}`;
    await mkdir(join(root, name));
    const result = spawnSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      [
        'create',
        '--offline',
        '--yes',
        'igra',
        '--',
        name,
        '--language',
        language,
        '--template',
        template,
        '--ide',
        template === 'audio' ? 'vscode' : 'none',
        '--no-install',
      ],
      {
        cwd: root,
        encoding: 'utf8',
        shell: process.platform === 'win32',
        env: {
          ...process.env,
          NODE_OPTIONS: `--import ${JSON.stringify(pathToFileURL(preload).href)}`,
          npm_config_update_notifier: 'false',
        },
        timeout: 60_000,
      },
    );
    assert.equal(result.status, 0, `${result.error ?? ''}\n${result.stdout}${result.stderr}`);
    const project = join(root, name);
    const manifest = JSON.parse(await readFile(join(project, 'package.json'), 'utf8'));
    assert.equal(manifest.name, name);
    assert.match(await readFile(join(project, 'AGENTS.md'), 'utf8'), /IGRA project guide/);
    assert.equal((await readdir(project)).includes('.vscode'), template === 'audio');
    assert.equal(Boolean(manifest.dependencies['@igrajs/audio']), template.includes('audio'));
    assert.equal(Boolean(manifest.dependencies['@igrajs/body']), template.includes('body'));
    assert.ok(await readFile(join(project, `igra.config.${language}`), 'utf8'));
    const source = await readFile(
      join(project, 'src', 'sketches', 'main', `main.${language}`),
      'utf8',
    );
    assert.match(source, /sketch\(/);
    assert.equal((await readdir(project)).includes('tsconfig.json'), language === 'ts');
  }
});
