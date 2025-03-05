import path from 'path';
import fs from 'fs';
import { importDefless } from './module.js';
import { findClosest, metaDirFile } from '@core/file.js';

export async function isIgraDev(importUrl: string) {
  try {
    const { __dirname } = metaDirFile(importUrl);

    let packageJsonPath = findClosest(__dirname, 'package.json')?.[0];
    if (!packageJsonPath) return false;

    packageJsonPath = path.resolve(
      path.dirname(packageJsonPath),
      '../package.json',
    );

    if (!fs.existsSync(packageJsonPath)) return false;

    const packageJson = await importDefless(packageJsonPath);

    if (packageJson?.default?.name === '@igrajs/root') return true;
  } catch {}
}
