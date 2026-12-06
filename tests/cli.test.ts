import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { cac } from 'cac';
import '../src/cli/commonOptions.js';
import { createCLIInput } from '../src/cli/utils.js';
import {
  createCreateCommand,
  createProject,
  createSketch,
  detectProjectIDE,
} from '../src/cli/commands/create.js';
import { createRunCommand } from '../src/cli/commands/run.js';

test('run command passes scalar flags and the positional sketch to execution', () => {
  const cli = cac('igra');
  createRunCommand(cli, 'dev', 'Run a sketch');
  const parsed = cli.parse(
    [
      'node',
      'igra',
      'dev',
      'body-recognition',
      '--config',
      'igra.config.ts',
      '--port',
      '1347',
      '--strictPort',
      '--host',
      'localhost',
      '--base',
      '/art/',
    ],
    { run: false },
  );
  const input = createCLIInput(...parsed.args, parsed.options);
  assert.deepEqual(input.args, ['body-recognition']);
  assert.equal(input.flags.config, 'igra.config.ts');
  assert.equal(input.flags.port, 1347);
  assert.equal(input.flags.strictPort, true);
  assert.equal(input.flags.host, 'localhost');
  assert.equal(input.flags.base, '/art/');
});

test('omitted config is left unset for automatic config discovery', () => {
  const cli = cac('igra');
  createRunCommand(cli, 'dev', 'Run a sketch');
  const parsed = cli.parse(['node', 'igra', 'dev'], { run: false });
  const input = createCLIInput(undefined, parsed.options);
  assert.deepEqual(input.args, []);
  assert.equal(input.flags.config, undefined);
  assert.equal(input.flags.root, '.');
  assert.equal(input.flags.port, 1337);
  assert.equal(input.flags.open, false);
});

test('create command parses project and sketch forms with generation options', () => {
  const cli = cac('igra');
  createCreateCommand(cli);
  const parsed = cli.parse(
    [
      'node',
      'igra',
      'create',
      'sketch',
      'lights',
      '--language',
      'js',
      '--template',
      'default',
      '--no-install',
    ],
    { run: false },
  );
  const input = createCLIInput(...parsed.args, parsed.options);

  assert.deepEqual(input.args, ['sketch', 'lights']);
  assert.equal(input.flags.language, 'js');
  assert.equal(input.flags.template, 'default');
  assert.equal(input.flags.install, false);

  const projectCli = cac('igra');
  createCreateCommand(projectCli);
  const projectParsed = projectCli.parse(
    ['node', 'igra', 'create', 'my-project', '--language', 'ts', '--ide', 'cursor'],
    {
      run: false,
    },
  );
  const projectInput = createCLIInput(...projectParsed.args, projectParsed.options);
  assert.deepEqual(projectInput.args, ['my-project']);
  assert.equal(projectInput.flags.language, 'ts');
  assert.equal(projectInput.flags.ide, 'cursor');
});

test('npm initializer accepts project names and the existing generation flags', () => {
  const cli = cac('create-igra');
  createCreateCommand(cli, { initializer: true });
  const parsed = cli.parse(
    [
      'node',
      'create-igra',
      'sketch',
      '--language',
      'ts',
      '--template',
      'audio-body',
      '--no-install',
    ],
    { run: false },
  );
  assert.deepEqual(parsed.args, ['sketch']);
  assert.equal(parsed.options.language, 'ts');
  assert.equal(parsed.options.template, 'audio-body');
  assert.equal(parsed.options.install, false);
});

test('editor detection avoids guessing from ambiguous terminals', () => {
  assert.equal(detectProjectIDE({}), undefined);
  assert.equal(detectProjectIDE({ TERM_PROGRAM: 'vscode' }), undefined);
  assert.equal(detectProjectIDE({ TERM_PROGRAM: 'cursor' }), 'cursor');
  assert.equal(detectProjectIDE({ TERM_PROGRAM: 'windsurf' }), 'windsurf');
  assert.equal(detectProjectIDE({ TERMINAL_EMULATOR: 'JetBrains-JediTerm' }), 'jetbrains');
  assert.equal(detectProjectIDE({ VSCODE_GIT_ASKPASS_NODE: 'C:\\Apps\\Code.exe' }), 'vscode');
  assert.equal(
    detectProjectIDE({ TERM_PROGRAM: 'vscode', VSCODE_GIT_ASKPASS_NODE: '/app/cursor' }),
    'cursor',
  );
});

test('project creation adds selected IDE files and shared agent guidance', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-create-ide-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = {
    'templates/project/package.json': '{"name":"{{projectName}}"}',
    'templates/project/AGENTS.md': '# IGRA project\n',
    'templates/sketch/default/template.json': JSON.stringify({
      label: 'Minimal sketch',
      description: 'Basic sketch',
      default: true,
    }),
    'templates/sketch/default/{{name}}.ts': 'export {};\n',
    'templates/ide/vscode/.vscode/launch.json': '{"version":"0.2.0"}',
    'templates/ide/jetbrains/.run/IGRA dev.run.xml': '<component />',
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = createTemplateFetch(files);
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  for (const ide of ['vscode', 'cursor', 'windsurf', 'jetbrains', 'none'] as const) {
    await createProject(ide, { root, language: 'js', template: 'default', install: false, ide });
    const project = join(root, ide);
    assert.equal(await readFile(join(project, 'AGENTS.md'), 'utf8'), '# IGRA project\n');
    const entries = await readdir(project);
    assert.equal(entries.includes('.vscode'), ['vscode', 'cursor', 'windsurf'].includes(ide));
    assert.equal(entries.includes('.run'), ide === 'jetbrains');
  }
  const savedTerminal = process.env.TERMINAL_EMULATOR;
  const savedProgram = process.env.TERM_PROGRAM;
  const savedExecutable = process.env.VSCODE_GIT_ASKPASS_NODE;
  t.after(() => {
    for (const [key, value] of [
      ['TERMINAL_EMULATOR', savedTerminal],
      ['TERM_PROGRAM', savedProgram],
      ['VSCODE_GIT_ASKPASS_NODE', savedExecutable],
    ]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  delete process.env.TERM_PROGRAM;
  delete process.env.VSCODE_GIT_ASKPASS_NODE;
  process.env.TERMINAL_EMULATOR = 'JetBrains-JediTerm';
  await createProject('detected', { root, language: 'js', template: 'default', install: false });
  assert.ok((await readdir(join(root, 'detected'))).includes('.run'));
  await createProject('override', {
    root,
    language: 'js',
    template: 'default',
    install: false,
    ide: 'none',
  });
  assert.ok(!(await readdir(join(root, 'override'))).includes('.run'));
  delete process.env.TERMINAL_EMULATOR;
  await createProject('undetected', {
    root,
    language: 'js',
    template: 'default',
    install: false,
  });
  assert.deepEqual((await readdir(join(root, 'undetected'))).sort(), [
    'AGENTS.md',
    'package.json',
    'src',
  ]);
  await assert.rejects(
    createProject('invalid', { root, language: 'js', ide: 'unknown', install: false }),
    /Unsupported IDE/,
  );
  await assert.rejects(readdir(join(root, 'invalid')), { code: 'ENOENT' });
  await assert.rejects(createSketch('example', { root, ide: 'vscode' }), /only supported/);
});

test('project creation fails without shared agent instructions or selected editor files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-create-missing-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = {
    'templates/project/package.json': '{"name":"{{projectName}}"}',
    'templates/sketch/default/template.json': JSON.stringify({
      label: 'Minimal sketch',
      description: 'Basic sketch',
      default: true,
    }),
    'templates/sketch/default/{{name}}.ts': 'export {};\n',
  };
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  globalThis.fetch = createTemplateFetch(files);
  await assert.rejects(
    createProject('no-agent', { root, ide: 'none', language: 'js', install: false }),
    /scaffold is missing AGENTS\.md/,
  );
  globalThis.fetch = createTemplateFetch({ ...files, 'templates/project/AGENTS.md': '# IGRA' });
  await assert.rejects(
    createProject('no-editor', { root, ide: 'vscode', language: 'js', install: false }),
    /No IDE template files/,
  );
  await assert.rejects(readdir(join(root, 'no-agent')), { code: 'ENOENT' });
  await assert.rejects(readdir(join(root, 'no-editor')), { code: 'ENOENT' });
});

test('project creation combines its scaffold with the selected sketch and dependencies', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-create-project-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = createTemplateFetch({
    'templates/project/package.json': JSON.stringify({
      name: '{{projectName}}',
      dependencies: { '@igrajs/core': '^{{coreVersion}}' },
    }),
    'templates/project/igra.config.ts': 'const label: string = "starter";\n',
    'templates/project/tsconfig.json': '{}',
    'templates/project/AGENTS.md': '# IGRA project\n',
    'templates/project/assets/.gitkeep': '',
    'templates/sketch/default/template.json': JSON.stringify({
      label: 'Minimal sketch',
      description: 'Basic sketch',
      default: true,
    }),
    'templates/sketch/default/{{name}}.ts': 'export {};\n',
    'templates/sketch/audio/template.json': JSON.stringify({
      label: 'Audio sketch',
      description: 'Audio-reactive starter',
      dependencies: { '@igrajs/audio': '^{{coreVersion}}' },
    }),
    'templates/sketch/audio/{{name}}.ts': 'const count: number = 1;\nexport default count;\n',
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await createProject('My Project', {
    root,
    template: 'audio',
    install: false,
    ide: 'none',
  });

  const projectRoot = join(root, 'My Project');
  const packageJson = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
  assert.equal(packageJson.name, 'my-project');
  assert.equal(packageJson.dependencies['@igrajs/core'], '^1.0.0-alpha.0');
  assert.equal(packageJson.dependencies['@igrajs/audio'], '^1.0.0-alpha.0');
  assert.match(
    await readFile(join(projectRoot, 'igra.config.js'), 'utf8'),
    /const label = "starter"/,
  );
  assert.match(
    await readFile(join(projectRoot, 'src', 'sketches', 'main', 'main.js'), 'utf8'),
    /const count = 1/,
  );
  assert.deepEqual((await readdir(projectRoot)).sort(), [
    'AGENTS.md',
    'assets',
    'igra.config.js',
    'package.json',
    'src',
  ]);
  await assert.rejects(readFile(join(projectRoot, 'tsconfig.json')), { code: 'ENOENT' });
});

test('project creation accepts empty directories and refuses non-empty destinations', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-create-empty-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const emptyDestination = join(root, 'empty');
  await mkdir(emptyDestination);

  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async (...args) => {
    fetchCount += 1;
    return createTemplateFetch({
      'templates/project/package.json': '{"name":"{{projectName}}"}',
      'templates/project/tsconfig.json': '{}',
      'templates/project/AGENTS.md': '# IGRA project\n',
      'templates/project/assets/.gitkeep': '',
      'templates/sketch/default/template.json': JSON.stringify({
        label: 'Minimal sketch',
        description: 'Basic sketch',
        default: true,
      }),
      'templates/sketch/default/{{name}}.ts': 'export {};\n',
    })(...args);
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await createProject('empty', {
    root,
    language: 'ts',
    template: 'default',
    install: false,
    ide: 'none',
  });
  assert.equal(fetchCount > 0, true);
  assert.equal(
    await readFile(join(emptyDestination, 'src', 'sketches', 'main', 'main.ts'), 'utf8'),
    'export {};\n',
  );
  assert.equal(await readFile(join(emptyDestination, 'tsconfig.json'), 'utf8'), '{}');

  const occupiedDestination = join(root, 'occupied');
  await mkdir(occupiedDestination);
  await writeFile(join(occupiedDestination, 'keep.txt'), 'keep');
  const beforeRefusal = fetchCount;
  await assert.rejects(
    createProject('occupied', { root, language: 'ts', template: 'default', install: false }),
    /not empty/,
  );
  assert.equal(fetchCount, beforeRefusal);
  assert.equal(await readFile(join(occupiedDestination, 'keep.txt'), 'utf8'), 'keep');
});

test('sketch creation inherits the project language and creates the canonical layout', async (t) => {
  const projectRoot = await mkdtemp(join(tmpdir(), 'igra-create-sketch-'));
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  await mkdir(join(projectRoot, 'src', 'sketches', 'existing'), { recursive: true });
  await writeFile(join(projectRoot, 'package.json'), '{"type":"module"}');
  await writeFile(join(projectRoot, 'src', 'sketches', 'existing', 'existing.ts'), 'export {};\n');

  const originalFetch = globalThis.fetch;
  globalThis.fetch = createTemplateFetch({
    'templates/sketch/default/template.json': JSON.stringify({
      label: 'Minimal sketch',
      description: 'Basic sketch',
      default: true,
    }),
    'templates/sketch/default/{{name}}.ts':
      'const title: string = "{{name}}";\nexport default title;\n',
    'templates/sketch/audio/template.json': JSON.stringify({
      label: 'Audio sketch',
      description: 'Audio-reactive starter',
      dependencies: { '@igrajs/audio': '^{{coreVersion}}' },
    }),
    'templates/sketch/audio/{{name}}.ts':
      'const title: string = "{{name}}";\nexport default title;\n',
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await createSketch('new-sketch', { root: projectRoot, template: 'default', install: false });

  assert.match(
    await readFile(join(projectRoot, 'src', 'sketches', 'new-sketch', 'new-sketch.ts'), 'utf8'),
    /const title: string = "new-sketch"/,
  );

  await createSketch('compiled-sketch', {
    root: projectRoot,
    language: 'js',
    template: 'default',
    install: false,
  });
  assert.match(
    await readFile(
      join(projectRoot, 'src', 'sketches', 'compiled-sketch', 'compiled-sketch.js'),
      'utf8',
    ),
    /const title = "compiled-sketch"/,
  );
  await assert.rejects(
    readFile(join(projectRoot, 'src', 'sketches', 'compiled-sketch', 'compiled-sketch.ts')),
    { code: 'ENOENT' },
  );

  await createSketch('audio-sketch', {
    root: projectRoot,
    template: 'audio',
    install: false,
  });
  const packageJson = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8'));
  assert.equal(packageJson.dependencies['@igrajs/audio'], '^1.0.0-alpha.0');
  assert.match(
    await readFile(join(projectRoot, 'src', 'sketches', 'audio-sketch', 'audio-sketch.js'), 'utf8'),
    /audio-sketch/,
  );
});

test('GitHub template failure does not create the project destination', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'igra-create-offline-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response('Unavailable', { status: 503, statusText: 'Unavailable' });
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await assert.rejects(
    createProject('not-created', { root, language: 'js', install: false }),
    /GitHub \(503 Unavailable\)/,
  );
  await assert.rejects(readdir(join(root, 'not-created')), { code: 'ENOENT' });
});

function createTemplateFetch(files: Record<string, string>): typeof fetch {
  const tree = Object.keys(files).map((path) => ({
    path,
    type: 'blob',
  }));
  return async (input) => {
    const url = String(input);
    if (url.includes('/git/trees/main?recursive=1')) {
      return new Response(JSON.stringify({ tree }), { status: 200 });
    }

    const encodedPath = new URL(url).pathname.slice('/baba-smila/igra-templates/main/'.length);
    const path = decodeURIComponent(encodedPath);
    const content = files[path];
    if (content === undefined) {
      return new Response('Not found', { status: 404, statusText: 'Not Found' });
    }
    return new Response(content, { status: 200 });
  };
}
