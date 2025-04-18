import path from 'path';
import fs from 'fs/promises';
import { createDir } from '@igrajs/core/file.js';
import { existsSync } from 'fs';

export function parseJson<T>(json: string): T {
  return JSON.parse(json) as T;
}

export async function writeJsonFile(data: any, ...paths: string[]) {
  const dest = path.join(...paths);
  const dir = path.dirname(dest);

  await createDir(dir);
  await fs.writeFile(dest, JSON.stringify(data, null, 1));
}

export async function readJsonFile<T>(...paths: string[]) {
  try {
    const source = path.join(...paths);

    if (!existsSync(source)) return null;

    const data = await fs.readFile(source, 'utf8');

    return parseJson<T>(data);
  } catch (err) {
    return null;
  }
}
