import { Config } from './config/Config.js';
import { SketchOptions } from './runtime/types/SketchOptions.js';
import { SketchSettings } from './types/index.js';

declare global {
  const ASSETS: any;
  const CONFIG: Config;
  const DEFAULTS: SketchSettings & {
    options?: SketchOptions;
  };
}

if (typeof window !== 'undefined') {
  window['ASSETS'] = ASSETS ?? {};
  window['DEFAULTS'] = DEFAULTS ?? {};
  window['CONFIG'] = CONFIG ?? {};
}
