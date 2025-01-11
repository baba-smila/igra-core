import { ConfigEnv, defineConfig as _defineConfig } from 'vite';
import { defaults } from '@igrajs/common/defaults';
import { IgraConfig } from './types';
import { IGRA_DEFAULTS } from './defaults';

type IgraConfigFnObject = (env: ConfigEnv) => IgraConfig;
type IgraConfigFnPromise = (env: ConfigEnv) => Promise<IgraConfig>;
type IgraConfigFn = (env: ConfigEnv) => IgraConfig | Promise<IgraConfig>;
type IgraConfigExport =
  | IgraConfig
  | Promise<IgraConfig>
  | IgraConfigFnObject
  | IgraConfigFnPromise
  | IgraConfigFn;

export function defineConfig(config: IgraConfig): IgraConfig;
export function defineConfig(config: Promise<IgraConfig>): Promise<IgraConfig>;
export function defineConfig(config: IgraConfigFnObject): IgraConfigFnObject;
export function defineConfig(config: IgraConfigFnPromise): IgraConfigFnPromise;
export function defineConfig(config: IgraConfigFn): IgraConfigFn;
export function defineConfig(config: IgraConfigExport): IgraConfigExport {
  let result: IgraConfig | Promise<IgraConfig>;

  if (typeof config == 'object') {
    defaults(config, IGRA_DEFAULTS);

    result = _defineConfig(config) as any;
  } else {
    result = _defineConfig(async (env) => {
      const userResult = config(env);

      if (userResult instanceof Promise) {
        const userConfig = await userResult;

        defaults(userConfig, IGRA_DEFAULTS);

        result = userConfig;
      } else {
        defaults(userResult, IGRA_DEFAULTS);

        return userResult;
      }
    }) as any;
  }

  return result;
}
