import { spawnSync } from 'node:child_process';
import { access, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { PACKAGE } from '#const';
import type { CAC } from 'cac';
import type { CLIInput } from '../types.js';
import { createCLIInput } from '../utils.js';
import {
  assertDestinationAvailable,
  fetchProjectIDEFiles,
  fetchProjectScaffold,
  fetchTemplateCatalog,
  replaceTemplateTokens,
  writeGeneratedFiles,
} from '../createTemplates.js';
import type {
  GeneratedFile,
  ProjectIDE,
  TemplateInfo,
  TemplateKind,
  TemplateLanguage,
} from '../createTemplates.js';
import '../commonOptions.js';

type CreateFlags = NonNullable<CLIInput['flags']>;

export function createCreateCommand(
  cli: CAC,
  { initializer = false }: { initializer?: boolean } = {},
) {
  cli
    .command(
      initializer ? '[name]' : 'create [target] [name]',
      initializer ? 'Create an IGRA project' : 'Create a project or a sketch',
    )
    .usage(
      initializer
        ? '[project-name] [--language ts|js] [--template <id>]'
        : 'create [project-name] [--template <id>] | create sketch [sketch-name] [--template <id>]',
    )
    .withCommonOptions()
    .withCommandCreateOptions()
    .action((...args: any[]) => {
      const input = createCLIInput(...args);
      const [target, name] = input.args ?? [];
      const flags = (input.flags ?? {}) as CreateFlags;

      let creation: Promise<void>;
      if (initializer && cli.args.length > 1) {
        creation = Promise.reject(new Error('Unexpected argument: provide a single project name.'));
      } else if (initializer) {
        creation = createProject(target, flags);
      } else if (target === 'sketch') {
        creation = createSketch(name, flags);
      } else if (target === 'project') {
        creation = createProject(name, flags);
      } else if (name === undefined) {
        creation = createProject(target, flags);
      } else {
        creation = Promise.reject(new Error('Use "igra create sketch <name>" to create a sketch.'));
      }

      return creation.catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Error: ${message}`);
        process.exitCode = 1;
      });
    });
}

export async function createProject(
  providedName: string | undefined,
  flags: CreateFlags,
): Promise<void> {
  const projectName = await getName(providedName, 'project');
  validateProjectName(projectName);

  const root = resolve(flags.root ?? '.');
  const rootStats = await stat(root);
  if (!rootStats.isDirectory()) {
    throw new Error(`Project parent "${root}" is not a directory.`);
  }

  const destination = join(root, projectName);
  await assertDestinationAvailable(destination);

  const language = await resolveLanguage(flags.language, undefined);
  const ide = await resolveProjectIDE(flags.ide);
  const sketchCatalog = await fetchTemplateCatalog('sketch');
  const sketchTemplate = await selectTemplate(sketchCatalog.templates, flags.template, 'sketch');
  const replacements = {
    projectName: toPackageName(projectName),
    coreVersion: PACKAGE.version,
  };
  const projectFiles = await fetchProjectScaffold(language, replacements);
  const ideFiles = await fetchProjectIDEFiles(ide, language, replacements);
  const sketchFiles = await sketchCatalog.render(sketchTemplate.id, language, {
    ...replacements,
    name: 'main',
  });
  mergeSketchDependencies(projectFiles, sketchTemplate.dependencies ?? {}, replacements);

  const files = [
    ...projectFiles,
    ...ideFiles,
    ...sketchFiles.map((file) => ({
      ...file,
      path: `src/sketches/main/${file.path}`,
    })),
  ];

  await writeGeneratedFiles(destination, files);
  console.log(
    `Created ${language.toUpperCase()} project "${projectName}" with the "${sketchTemplate.id}" sketch at ${destination}.`,
  );

  if (await shouldInstall(flags.install)) {
    await installDependencies(destination);
    console.log('Dependencies installed.');
  } else {
    console.log(
      `Next: cd "${destination}" and install dependencies with pnpm install or npm install.`,
    );
  }
}

function mergeSketchDependencies(
  projectFiles: GeneratedFile[],
  dependencies: Record<string, string>,
  replacements: Record<string, string>,
): void {
  const packageFile = projectFiles.find((file) => file.path === 'package.json');
  if (!packageFile || typeof packageFile.content !== 'string') {
    throw new Error('The project scaffold must contain a text package.json file.');
  }

  packageFile.content = mergePackageDependencies(packageFile.content, dependencies, replacements);
}

function mergePackageDependencies(
  packageContent: string,
  dependencies: Record<string, string>,
  replacements: Record<string, string>,
): string {
  let packageJson: unknown;
  try {
    packageJson = JSON.parse(packageContent);
  } catch (error) {
    throw new Error('The project package.json is not valid JSON.', { cause: error });
  }

  if (!isPackageJson(packageJson)) {
    throw new Error('The project package.json must contain a JSON object and valid dependencies.');
  }

  const resolvedDependencies = Object.fromEntries(
    Object.entries(dependencies).map(([dependency, version]) => [
      dependency,
      replaceTemplateTokens(version, replacements),
    ]),
  );
  const hasChanges = Object.entries(resolvedDependencies).some(
    ([dependency, version]) => packageJson.dependencies?.[dependency] !== version,
  );
  if (!hasChanges) return packageContent;

  packageJson.dependencies = {
    ...packageJson.dependencies,
    ...resolvedDependencies,
  };
  return `${JSON.stringify(packageJson, null, 2)}\n`;
}

function isPackageJson(
  value: unknown,
): value is { dependencies?: Record<string, string>; [key: string]: unknown } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const dependencies = (value as Record<string, unknown>).dependencies;
  return dependencies === undefined || isStringRecord(dependencies);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((item) => typeof item === 'string')
  );
}

export async function createSketch(
  providedName: string | undefined,
  flags: CreateFlags,
): Promise<void> {
  if (flags.ide !== undefined) {
    throw new Error('--ide is only supported when creating a project.');
  }
  const sketchName = await getName(providedName, 'sketch');
  validateSketchName(sketchName);

  const projectRoot = resolve(flags.root ?? '.');
  await assertIgraProject(projectRoot);

  const sketchDirectory = join(projectRoot, 'src', 'sketches', sketchName);
  await assertDestinationAvailable(sketchDirectory);

  const inheritedLanguage = await inferProjectLanguage(projectRoot);
  const language = await resolveLanguage(flags.language, inheritedLanguage);
  const catalog = await fetchTemplateCatalog('sketch');
  const template = await selectTemplate(catalog.templates, flags.template, 'sketch');
  const files = await catalog.render(template.id, language, {
    name: sketchName,
    coreVersion: PACKAGE.version,
  });

  const packagePath = join(projectRoot, 'package.json');
  let updatedPackage: string | undefined;
  if (Object.keys(template.dependencies ?? {}).length > 0) {
    const packageContent = await readFile(packagePath, 'utf8');
    updatedPackage = mergePackageDependencies(packageContent, template.dependencies ?? {}, {
      coreVersion: PACKAGE.version,
    });
  }

  await writeGeneratedFiles(sketchDirectory, files);
  if (updatedPackage !== undefined) await writeFile(packagePath, updatedPackage);
  console.log(`Created ${language.toUpperCase()} sketch "${sketchName}" at ${sketchDirectory}.`);
}

const PROJECT_IDES: ProjectIDE[] = ['vscode', 'cursor', 'windsurf', 'jetbrains', 'none'];

export function detectProjectIDE(env: NodeJS.ProcessEnv): ProjectIDE | undefined {
  const terminal = env.TERM_PROGRAM?.toLowerCase();
  if (terminal === 'cursor' || terminal === 'windsurf') return terminal;
  if (env.TERMINAL_EMULATOR === 'JetBrains-JediTerm') return 'jetbrains';

  // VS Code forks commonly identify TERM_PROGRAM as "vscode"; use the executable instead.
  const executable = env.VSCODE_GIT_ASKPASS_NODE?.replace(/\\/g, '/').toLowerCase();
  const name = executable
    ?.split('/')
    .pop()
    ?.replace(/\.exe$/, '');
  if (name === 'code' || name === 'code-insiders') return 'vscode';
  if (name === 'cursor' || name === 'windsurf') return name;
  return undefined;
}

async function resolveProjectIDE(requested: string | undefined): Promise<ProjectIDE> {
  if (requested !== undefined) {
    const ide = PROJECT_IDES.find((candidate) => candidate === requested.toLowerCase());
    if (!ide) {
      throw new Error(`Unsupported IDE "${requested}". Choose ${PROJECT_IDES.join(', ')}.`);
    }
    return ide;
  }

  const detected = detectProjectIDE(process.env);
  if (detected) {
    console.log(`Detected IDE: ${detected}. Use --ide to override.`);
    return detected;
  }
  if (!isInteractive()) {
    console.log(
      'IDE could not be detected; no editor files will be added. Use --ide to select one.',
    );
    return 'none';
  }
  const selected = await promptChoice('IDE', PROJECT_IDES, 'none');
  const ide = PROJECT_IDES.find((candidate) => candidate === selected);
  if (!ide) throw new Error(`Unsupported IDE "${selected}".`);
  return ide;
}

async function getName(providedName: string | undefined, kind: TemplateKind): Promise<string> {
  if (providedName !== undefined) {
    const name = providedName.trim();
    if (name.length > 0) {
      return name;
    }
  }

  if (!isInteractive()) {
    throw new Error(`A ${kind} name is required when the CLI is not interactive.`);
  }

  while (true) {
    const answer = await prompt(`${kind === 'project' ? 'Project' : 'Sketch'} name: `);
    if (answer.trim().length > 0) {
      return answer.trim();
    }
    console.log('A name is required.');
  }
}

function validateProjectName(name: string): void {
  if (
    name === '.' ||
    name === '..' ||
    /[<>:"/\\|?*]/.test(name) ||
    name.includes('\0') ||
    name.trim() !== name
  ) {
    throw new Error(
      `Invalid project name "${name}". Use a single folder name without reserved path characters.`,
    );
  }
}

function validateSketchName(name: string): void {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name)) {
    throw new Error(
      `Invalid sketch name "${name}". Use letters, numbers, hyphens, or underscores.`,
    );
  }
}

async function assertIgraProject(projectRoot: string): Promise<void> {
  const [packageExists, sourceExists] = await Promise.all([
    exists(join(projectRoot, 'package.json')),
    exists(join(projectRoot, 'src')),
  ]);

  if (!packageExists || !sourceExists) {
    throw new Error(`"${projectRoot}" is not an IGRA project; expected package.json and src/.`);
  }

  const sourceStats = await stat(join(projectRoot, 'src'));
  if (!sourceStats.isDirectory()) {
    throw new Error(`"${projectRoot}" is not an IGRA project; expected src/ to be a directory.`);
  }
}

async function inferProjectLanguage(projectRoot: string): Promise<TemplateLanguage | undefined> {
  const sketchesRoot = join(projectRoot, 'src', 'sketches');
  let directories: string[];
  try {
    directories = await readdir(sketchesRoot, { withFileTypes: true }).then((entries) =>
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
    );
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }

  const languages = new Set<TemplateLanguage>();
  for (const directory of directories) {
    const sketchPath = join(sketchesRoot, directory);
    const entryNames = ['index', 'main', directory];
    for (const entryName of entryNames) {
      if (await exists(join(sketchPath, `${entryName}.ts`))) {
        languages.add('ts');
      }
      if (await exists(join(sketchPath, `${entryName}.js`))) {
        languages.add('js');
      }
    }
  }

  return languages.size === 1 ? [...languages][0] : undefined;
}

async function resolveLanguage(
  requested: string | undefined,
  inherited: TemplateLanguage | undefined,
): Promise<TemplateLanguage> {
  if (requested !== undefined) {
    const language = requested.toLowerCase();
    if (language === 'ts' || language === 'js') {
      return language;
    }
    throw new Error(`Unsupported language "${requested}". Choose "ts" or "js".`);
  }

  if (inherited) {
    return inherited;
  }

  if (!isInteractive()) {
    return 'js';
  }

  return (await promptChoice('Language', ['js', 'ts'], 'js')) as TemplateLanguage;
}

async function selectTemplate(
  templates: TemplateInfo[],
  requestedId: string | undefined,
  kind: TemplateKind,
): Promise<TemplateInfo> {
  if (requestedId) {
    const requested = templates.find((template) => template.id === requestedId);
    if (!requested) {
      throw new Error(
        `Unknown ${kind} template "${requestedId}". Available templates: ${templates
          .map((item) => item.id)
          .join(', ')}.`,
      );
    }
    return requested;
  }

  const defaultTemplate = templates.find((template) => template.isDefault) ?? templates[0];
  if (!isInteractive() || templates.length === 1) {
    return defaultTemplate;
  }

  const choice = await promptChoice(
    `${kind === 'project' ? 'Project' : 'Sketch'} template`,
    templates.map((template) => template.id),
    defaultTemplate.id,
    templates.map((template) => `${template.label} - ${template.description}`),
  );
  return templates.find((template) => template.id === choice) ?? defaultTemplate;
}

async function shouldInstall(installFlag: boolean | undefined): Promise<boolean> {
  if (installFlag !== undefined) {
    return installFlag;
  }
  if (!isInteractive()) {
    return false;
  }

  return promptConfirm('Install dependencies now?');
}

async function installDependencies(projectDirectory: string): Promise<void> {
  const packageManager = detectPackageManager();
  if (!packageManager) {
    throw new Error(
      `Project files were created at "${projectDirectory}", but neither pnpm nor npm is available. Install a package manager, then run "pnpm install" or "npm install" in that directory.`,
    );
  }

  const result = spawnSync(packageManager, ['install'], {
    cwd: projectDirectory,
    shell: process.platform === 'win32',
    stdio: 'inherit',
    windowsHide: true,
  });

  if (result.error) {
    throw new Error(`Could not run ${packageManager} install in "${projectDirectory}".`, {
      cause: result.error,
    });
  }
  if (result.status !== 0) {
    throw new Error(
      `Dependency installation failed in "${projectDirectory}" (${packageManager} exited with ${result.status ?? 'no status'}). The generated files were kept.`,
    );
  }
}

function detectPackageManager(): 'pnpm' | 'npm' | undefined {
  for (const packageManager of ['pnpm', 'npm'] as const) {
    const result = spawnSync(packageManager, ['--version'], {
      encoding: 'utf8',
      shell: process.platform === 'win32',
      stdio: 'ignore',
      windowsHide: true,
    });
    if (!result.error && result.status === 0) {
      return packageManager;
    }
  }

  return undefined;
}

function toPackageName(projectName: string): string {
  const normalized = projectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'igra-project';
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

function isInteractive(): boolean {
  return stdin.isTTY === true && stdout.isTTY === true;
}

async function promptChoice(
  label: string,
  choices: string[],
  defaultChoice: string,
  displayLabels = choices,
): Promise<string> {
  const defaultIndex = choices.indexOf(defaultChoice);
  const options = choices
    .map((choice, index) => `${index + 1}) ${displayLabels[index]}`)
    .join('  ');

  while (true) {
    const answer = await prompt(`${label}: ${options} [${defaultIndex + 1}]: `);
    if (!answer.trim()) {
      return defaultChoice;
    }
    const selectedIndex = Number(answer) - 1;
    if (Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex < choices.length) {
      return choices[selectedIndex];
    }
    const selected = choices.find((choice) => choice === answer.trim());
    if (selected) {
      return selected;
    }
    console.log(`Choose a number from 1 to ${choices.length}.`);
  }
}

async function promptConfirm(question: string): Promise<boolean> {
  const answer = await prompt(`${question} [Y/n] `);
  return !/^(?:n|no)$/i.test(answer.trim());
}

async function prompt(question: string): Promise<string> {
  const readline = createInterface({ input: stdin, output: stdout });
  try {
    return await readline.question(question);
  } finally {
    readline.close();
  }
}
