import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BUILD_FINGERPRINT_VERSION = '1';

export function getBuildFingerprintPath(outDir: string) {
  const key = createHash('sha256').update(path.resolve(outDir)).digest('hex');
  const cacheDirectory = path.join(os.tmpdir(), 'igrajs-build-cache');
  fs.mkdirSync(cacheDirectory, { recursive: true });
  return path.join(cacheDirectory, `${key}.fingerprint`);
}

export function createBuildFingerprint(
  inputs: string[],
  excludedPaths: string[] = [],
  values: unknown[] = [],
) {
  const hash = createHash('sha256');
  const excluded = excludedPaths.map((item) => path.resolve(item));
  hash.update(`${BUILD_FINGERPRINT_VERSION}\0`);
  hash.update(`${JSON.stringify(values)}\0`);

  const visit = (item: string) => {
    const absolutePath = path.resolve(item);
    if (isExcluded(absolutePath, excluded)) return;

    let stats: fs.Stats;
    try {
      stats = fs.lstatSync(absolutePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        hash.update(`missing:${absolutePath}\0`);
        return;
      }
      throw error;
    }

    hash.update(`${absolutePath}\0${stats.mode}\0`);

    if (stats.isSymbolicLink()) {
      hash.update(`${fs.readlinkSync(absolutePath)}\0`);
    } else if (stats.isDirectory()) {
      for (const name of fs.readdirSync(absolutePath).sort()) {
        visit(path.join(absolutePath, name));
      }
    } else {
      hash.update(`${stats.size}\0${stats.mtimeMs}\0`);
    }
  };

  for (const input of [...inputs].map((item) => path.resolve(item)).sort()) visit(input);

  return hash.digest('hex');
}

function isExcluded(absolutePath: string, excludedPaths: string[]) {
  if (
    absolutePath
      .split(path.sep)
      .some((part) => part === 'node_modules' || part === '.git')
  )
    return true;

  return excludedPaths.some(
    (excluded) =>
      absolutePath === excluded || absolutePath.startsWith(`${excluded}${path.sep}`),
  );
}
