import type { ConfigEnv, UserConfig } from 'vite';
export type { ConfigEnv, UserConfig } from 'vite';

export type IgraConfig = UserConfig & {
  backendPort?: number;
};
export type IgraConfigFnObject = (env: ConfigEnv) => IgraConfig;
export type IgraConfigFnPromise = (env: ConfigEnv) => Promise<IgraConfig>;
export type IgraConfigFn = (env: ConfigEnv) => IgraConfig | Promise<IgraConfig>;
export type IgraConfigExport =
  | IgraConfig
  | Promise<IgraConfig>
  | IgraConfigFnObject
  | IgraConfigFnPromise
  | IgraConfigFn;
