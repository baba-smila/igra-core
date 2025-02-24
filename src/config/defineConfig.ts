import { defineConfig as _defineConfig, ConfigEnv } from 'vite';
import { IgraConfig } from './IgraConfig.js';

// export type IgraConfigFnObject = (env: ConfigEnv) => IgraConfig;
// export type IgraConfigFnPromise = (env: ConfigEnv) => Promise<IgraConfig>;
// export type IgraConfigFn = (env: ConfigEnv) => IgraConfig | Promise<IgraConfig>;
// export type IgraConfigExport =
//   | IgraConfig
//   | Promise<IgraConfig>
//   | IgraConfigFnObject
//   | IgraConfigFnPromise
//   | IgraConfigFn;

export function defineConfig(config: IgraConfig): IgraConfig {
  // export function defineConfig(config: Promise<IgraConfig>): Promise<IgraConfig>;
  // export function defineConfig(config: IgraConfigFnObject): IgraConfigFnObject;
  // export function defineConfig(config: IgraConfigFnPromise): IgraConfigFnPromise;
  // export function defineConfig(config: IgraConfigFn): IgraConfigFn;
  // export function defineConfig(config: IgraConfigExport): IgraConfigExport {
  return config;
}
