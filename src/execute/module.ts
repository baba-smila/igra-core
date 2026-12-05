import { findClosest } from '@igrajs/core/file.js';
import { isWindows } from '@igrajs/core/internal/state.js';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function addFileNodeModules(scriptPath: string, maxDepth = 5) {
  const node_modules = findClosest(scriptPath, 'node_modules', maxDepth);

  if (!node_modules.length) throw new Error(`node_modules not found for ${scriptPath}`);

  addDirToNodePath(node_modules[0]);
}

export async function addDirToNodePath(moduleDir: string) {
  const separator = isWindows ? ';' : ':';

  process.env.NODE_PATH =
    moduleDir + (process.env.NODE_PATH ? separator + process.env.NODE_PATH : '');

  const { Module } = await importDefless('module');

  Module._initPaths();
}

export function importDefless(id: string, isFile = false) {
  return import(/* @vite-ignore */ prepareImportId(id, isFile));
}

export async function importTS(id: string, isFile = false) {
  const { register } = await import('ts-node');

  // register({
  //   esm: true,
  //   require: ['tsconfig-paths/register'],
  // });

  return await import(/* @vite-ignore */ prepareImportId(id, isFile));
}

function prepareImportId(id: string, isFile: boolean): string {
  return `${isFile ? pathToFileURL(resolve(id)).href : id}?c=${Date.now()}`;
}
