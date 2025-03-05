import { IndexHtmlTransformHook, IndexHtmlTransformResult, Plugin } from 'vite';
import { IgraInlineConfig } from '@core/config/IgraConfig.js';
import { createHtmlPlugin } from 'vite-plugin-html';
import fs from 'fs';

type ViteIgraPluginOptions = {
  configResolved: (config: IgraInlineConfig) => void;
};

const viteIgraPlugin = ({
  // indexPath,
  configResolved,
}: ViteIgraPluginOptions): Plugin => {
  return {
    name: 'html-transform',
    configResolved: (config) => {
      configResolved?.(config as any);
    },
  };
};

export default viteIgraPlugin;
