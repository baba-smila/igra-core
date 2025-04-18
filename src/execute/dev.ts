import { resolve, dirname } from 'path';
import fs from 'fs';
import { importDefless } from './module.js';
import { findClosest, metaDirFile } from '@igrajs/core/file.js';

export async function isIgraDev(path: string) {
  let dir: string;
  if (path.startsWith('file:')) {
    const { __dirname } = metaDirFile(path);
    dir = __dirname;
  } else dir = path;

  let packageJsonPath = findClosest(dir, 'package.json')?.[0];
  if (!packageJsonPath) return false;

  packageJsonPath = resolve(dirname(packageJsonPath), '../package.json');

  if (!fs.existsSync(packageJsonPath)) return false;

  const packageJson = await importDefless(packageJsonPath, true);

  if (packageJson?.default?.name.includes('root')) return true;
}
