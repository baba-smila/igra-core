import { lstat, mkdir, readdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import * as ts from 'typescript';

export type TemplateKind = 'project' | 'sketch';
export type TemplateLanguage = 'ts' | 'js';
export type ProjectIDE = 'vscode' | 'cursor' | 'windsurf' | 'jetbrains' | 'none';

export interface TemplateInfo {
  id: string;
  label: string;
  description: string;
  isDefault: boolean;
  dependencies?: Record<string, string>;
}

export interface GeneratedFile {
  path: string;
  content: string | Buffer;
}

interface GitTreeResponse {
  truncated?: boolean;
  tree?: Array<{ path: string; type: string }>;
}

interface TemplateManifest {
  label?: unknown;
  description?: unknown;
  default?: unknown;
  dependencies?: unknown;
}

interface TemplateCatalog {
  templates: TemplateInfo[];
  render(
    id: string,
    language: TemplateLanguage,
    replacements: Record<string, string>,
  ): Promise<GeneratedFile[]>;
}

const REPOSITORY = 'baba-smila/igra-templates';
const REF = 'main';
const TREE_URL = `https://api.github.com/repos/${REPOSITORY}/git/trees/${REF}?recursive=1`;
const TEMPLATE_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export async function fetchProjectScaffold(
  language: TemplateLanguage,
  replacements: Record<string, string>,
): Promise<GeneratedFile[]> {
  const prefix = 'templates/project/';
  const filePaths = (await fetchTemplatePaths()).filter((filePath) => filePath.startsWith(prefix));
  const files = await renderTemplateFiles(
    filePaths,
    prefix,
    language,
    replacements,
    'Project scaffold',
  );
  if (files.length === 0) {
    throw new Error(`No project scaffold files were found in ${REPOSITORY}/${prefix}.`);
  }
  if (!files.some((file) => file.path === 'AGENTS.md')) {
    throw new Error(`The project scaffold is missing AGENTS.md in ${REPOSITORY}/${prefix}.`);
  }
  return files;
}

export async function fetchProjectIDEFiles(
  ide: ProjectIDE,
  language: TemplateLanguage,
  replacements: Record<string, string>,
): Promise<GeneratedFile[]> {
  if (ide === 'none') return [];

  const template = ide === 'jetbrains' ? 'jetbrains' : 'vscode';
  const prefix = `templates/ide/${template}/`;
  const filePaths = (await fetchTemplatePaths()).filter((filePath) => filePath.startsWith(prefix));
  const files = await renderTemplateFiles(
    filePaths,
    prefix,
    language,
    replacements,
    'IDE template',
  );
  if (files.length === 0) {
    throw new Error(`No IDE template files were found in ${REPOSITORY}/${prefix}.`);
  }
  return files;
}

export async function fetchTemplateCatalog(kind: 'sketch'): Promise<TemplateCatalog> {
  const filePaths = await fetchTemplatePaths();
  const prefix = `templates/${kind}/`;
  const ids = [
    ...new Set(
      filePaths
        .filter((filePath) => filePath.startsWith(prefix))
        .map((filePath) => filePath.slice(prefix.length).split('/')[0]),
    ),
  ]
    .filter(Boolean)
    .sort();

  if (ids.length === 0) {
    throw new Error(`No ${kind} templates were found in ${REPOSITORY}/${prefix}.`);
  }

  const templates: TemplateInfo[] = [];

  for (const id of ids) {
    if (!TEMPLATE_ID_PATTERN.test(id)) {
      throw new Error(`Invalid template id "${id}" in ${REPOSITORY}/${prefix}.`);
    }

    const manifestPath = `${prefix}${id}/template.json`;
    if (!filePaths.includes(manifestPath)) {
      throw new Error(`Template "${id}" is missing ${manifestPath}.`);
    }

    const manifestResponse = await fetchChecked(
      rawFileUrl(manifestPath),
      `Template "${id}" metadata`,
    );
    const manifest = (await manifestResponse.json()) as TemplateManifest;
    let dependencies: Record<string, string> | undefined;
    if (manifest.dependencies !== undefined) {
      if (!isStringRecord(manifest.dependencies)) {
        throw new Error(
          `Invalid metadata in ${manifestPath}; expected label, description, optional default, and string dependencies.`,
        );
      }
      dependencies = manifest.dependencies;
    }

    if (
      typeof manifest.label !== 'string' ||
      typeof manifest.description !== 'string' ||
      (manifest.default !== undefined && typeof manifest.default !== 'boolean') ||
      Object.keys(dependencies ?? {}).some((dependency) => dependency.trim().length === 0)
    ) {
      throw new Error(
        `Invalid metadata in ${manifestPath}; expected label, description, optional default, and string dependencies.`,
      );
    }

    templates.push({
      id,
      label: manifest.label,
      description: manifest.description,
      isDefault: manifest.default === true,
      dependencies,
    });
  }

  const defaultCount = templates.filter((template) => template.isDefault).length;
  if (defaultCount !== 1) {
    throw new Error(
      `Exactly one ${kind} template must be marked as the default in ${REPOSITORY}/${prefix}.`,
    );
  }

  return {
    templates,
    async render(id, language, replacements) {
      const selected = templates.find((template) => template.id === id);
      if (!selected) {
        throw new Error(`Unknown ${kind} template "${id}".`);
      }

      const sourcePrefix = `${prefix}${id}/`;
      const sourcePaths = filePaths.filter((filePath) => filePath.startsWith(sourcePrefix));
      const files = await renderTemplateFiles(
        sourcePaths,
        sourcePrefix,
        language,
        replacements,
        `Template "${id}"`,
        true,
      );

      if (files.length === 0) {
        throw new Error(`Template "${id}" does not contain any files.`);
      }

      return files;
    },
  };
}

async function fetchTemplatePaths(): Promise<string[]> {
  const treeResponse = await fetchChecked(TREE_URL, 'GitHub template catalog');
  const tree = (await treeResponse.json()) as GitTreeResponse;
  if (!Array.isArray(tree.tree) || tree.truncated) {
    throw new Error(`GitHub returned an incomplete template catalog for ${REPOSITORY}.`);
  }
  return tree.tree.filter((entry) => entry.type === 'blob').map((entry) => entry.path);
}

async function renderTemplateFiles(
  sourcePaths: string[],
  sourcePrefix: string,
  language: TemplateLanguage,
  replacements: Record<string, string>,
  resource: string,
  skipManifest = false,
): Promise<GeneratedFile[]> {
  const files: GeneratedFile[] = [];
  for (const sourcePath of sourcePaths) {
    const sourceRelativePath = sourcePath.slice(sourcePrefix.length);
    if (skipManifest && sourceRelativePath === 'template.json') continue;
    if (language === 'js' && sourceRelativePath === 'tsconfig.json') continue;

    const templatePath = replaceTokens(sourceRelativePath, replacements);
    if (language === 'js' && templatePath.endsWith('.d.ts')) continue;
    assertTemplatePath(templatePath);
    const response = await fetchChecked(rawFileUrl(sourcePath), `${resource} file "${sourcePath}"`);
    const content = Buffer.from(await response.arrayBuffer());

    if (language === 'js' && templatePath.endsWith('.ts') && !templatePath.endsWith('.d.ts')) {
      files.push({
        path: templatePath.slice(0, -3) + '.js',
        content: transpileTypeScript(
          replaceTokens(content.toString('utf8'), replacements),
          sourcePath,
        ),
      });
    } else if (isTextFile(templatePath)) {
      files.push({
        path: templatePath,
        content: replaceTokens(content.toString('utf8'), replacements),
      });
    } else {
      files.push({ path: templatePath, content });
    }
  }
  return files;
}

export async function assertDestinationAvailable(destination: string): Promise<void> {
  let destinationStats: Awaited<ReturnType<typeof lstat>>;
  try {
    destinationStats = await lstat(destination);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return;
    }
    throw error;
  }

  if (!destinationStats.isDirectory() || destinationStats.isSymbolicLink()) {
    throw new Error(`Destination "${destination}" exists and is not a regular directory.`);
  }

  const entries = await readdir(destination);
  if (entries.length > 0) {
    throw new Error(`Destination "${destination}" is not empty; refusing to overwrite files.`);
  }
}

export async function writeGeneratedFiles(
  destination: string,
  files: GeneratedFile[],
): Promise<void> {
  const resolvedDestination = resolve(destination);
  await mkdir(resolvedDestination, { recursive: true });

  for (const file of files) {
    assertTemplatePath(file.path);
    const outputPath = resolve(resolvedDestination, ...file.path.split('/'));
    const outputRelative = relative(resolvedDestination, outputPath);
    if (
      isAbsolute(outputRelative) ||
      outputRelative === '..' ||
      outputRelative.startsWith(`..${sep}`)
    ) {
      throw new Error(`Template output path "${file.path}" escapes the destination directory.`);
    }

    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, file.content, { flag: 'wx' });
  }
}

function assertTemplatePath(filePath: string): void {
  if (
    !filePath ||
    isAbsolute(filePath) ||
    filePath.split(/[\\/]/).some((part) => part === '..' || part === '')
  ) {
    throw new Error(`Invalid template file path "${filePath}".`);
  }
}

function isTextFile(filePath: string): boolean {
  return /\.(?:json|md|txt|html|css|scss|svg|ya?ml|xml|js|ts)$/i.test(filePath);
}

export function replaceTemplateTokens(
  content: string,
  replacements: Record<string, string>,
): string {
  return content.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (token, key: string) => {
    if (!(key in replacements)) {
      throw new Error(`No value was provided for template token "${token}".`);
    }
    return replacements[key];
  });
}

function replaceTokens(content: string, replacements: Record<string, string>): string {
  return replaceTemplateTokens(content, replacements);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((item) => typeof item === 'string')
  );
}

function transpileTypeScript(source: string, sourcePath: string): string {
  const result = ts.transpileModule(source, {
    fileName: sourcePath,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const errors = (result.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );

  if (errors.length > 0) {
    const messages = errors
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
      .join('\n');
    throw new Error(`Could not compile template file "${sourcePath}":\n${messages}`);
  }

  return result.outputText;
}

function rawFileUrl(filePath: string): string {
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  return `https://raw.githubusercontent.com/${REPOSITORY}/${REF}/${encodedPath}`;
}

async function fetchChecked(url: string, resource: string): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(15_000),
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'igra-cli',
      },
    });
  } catch (error) {
    throw new Error(`Could not reach GitHub while fetching ${resource}.`, { cause: error });
  }

  if (!response.ok) {
    throw new Error(
      `Could not fetch ${resource} from GitHub (${response.status} ${response.statusText}).`,
    );
  }

  return response;
}
