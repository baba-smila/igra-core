import fs from 'fs/promises';
import { existsSync, readdirSync } from 'fs';
import fg from 'fast-glob';
import path from 'path';
import { normalize } from 'path';
import { matchInArray } from '@igrajs/core/regex.js';
import { isWindows } from './internal/state.js';

export function replaceIllegalFileChars(path: string, spaceChar = '_') {
  return path.replaceAll(' ', spaceChar).replace(/([^a-z0-9\.\-_\s]+)/gi, '');
}

export function noExt(filePath: string) {
  return filePath.replace(path.extname(filePath), '');
}

// Scan a dir recursively and create an index object
// If relativeTo is provided, the paths will be relative to that path - otherwise they will be absolute
export async function dirIndexObject(
  dir: string,
  relativeFrom: string = '',
  options: {
    rootSlash: boolean;
  } = {
    rootSlash: false,
  },
) {
  const { rootSlash } = options;

  async function scan(dir: string, relativeTo: string, depth = 0) {
    const entries = await fs.readdir(dir, {
      recursive: true,
    });
    const index: any = {};

    for (let name of entries) {
      const entryPath = path.join(dir, name);
      const nameNoExt = noExt(name);

      if ((await fs.stat(entryPath)).isDirectory())
        index[name] = await scan(entryPath, relativeTo, depth + 1);
      else
        index[name] = relativeTo
          ? (rootSlash ? '/' : '') + path.relative(relativeTo, entryPath)
          : entryPath;

      // Allow access to files by their name without extension
      // If two files with the same name without extension exist, the last one will survive
      // Add an underscore prefix if the name without extension is a number
      index[(!isNaN(Number(nameNoExt)) ? '_' : '') + nameNoExt] = index[name];
    }

    // Replace all backslashes with forward slashes for cross-platform compatibility
    if (isWindows) {
      for (const key in index) {
        if (typeof index[key] === 'string') {
          index[key] = index[key].replace(/\\/g, '/');
        }
      }
    }

    return index;
  }

  return await scan(dir, relativeFrom);
}

export async function deleteFile(...paths: string[]) {
  const file = path.join(...paths);

  if (!existsSync(file)) return;

  await fs.unlink(file);
}

export async function createDir(...paths: string[]) {
  const dir = path.join(...paths);

  if (!existsSync(dir)) await fs.mkdir(dir, { recursive: true });
}

export async function* readDirs(...paths: string[]) {
  const dir = path.join(...paths);
  await createDir(dir);
  const entries = await fs.readdir(dir);

  for (const entry of entries) {
    const entryPath = path.join(dir, entry);
    const stats = await fs.stat(entryPath);

    if (stats.isDirectory()) yield entry;
  }
}

export function searchFilesSync(pattern: string, ...paths: string[]) {
  const dir = path.join(...paths);

  if (!existsSync(dir)) return [];

  const files = readdirSync(dir, { recursive: true }) as string[];

  return files.filter(matchInArray(pattern, 'exact'));
}

export function findClosest(startPath: string, globPattern: string, maxDepth = 3) {
  let currentPath = startPath;

  while (currentPath !== path.parse(currentPath).root && maxDepth-- > 0) {
    const find = fg.sync(globPattern, { cwd: currentPath });

    if (find.length) return find.map((file) => path.join(currentPath, file));

    currentPath = path.dirname(currentPath);
  }

  return null;
}

export function findInDir(dir: string, globPattern: string) {
  const matches = fg.sync(globPattern, { cwd: dir });
  return matches.map((file) => path.join(dir, file));
}

export function fileUrlIfWindows(path: string) {
  return isWindows && !path.startsWith('file:') ? `file://${normalize(path)}` : normalize(path);
}

export function preparePath(path: string) {
  return isWindows ? fileUrlIfWindows(path) : path;
}

export function ifExists(path: string) {
  return existsSync(normalize(path)) ? path : null;
}

export function metaDirFile(metaUrl: string) {
  const __filename = isWindows ? metaUrl.replace('file:///', '') : metaUrl.replace('file://', '');
  const __dirname = path.dirname(__filename);

  return {
    __filename,
    __dirname,
  };
}

export function forwardSlashes(path: string) {
  return path.replace(/\\/g, '/');
}

export async function isFolder(pathToCheck: string) {
  return (await fs.stat(pathToCheck)).isDirectory();
}
