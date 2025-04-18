import { d } from '@igrajs/core/defaults.js';
import { SketchOptions } from '@igrajs/core/runtime/types/SketchOptions.js';
import { SketchSettings } from '@igrajs/core/types/index.js';
import type { InlineConfig, SassPreprocessorOptions, UserConfig } from 'vite';
export type { ConfigEnv, UserConfig } from 'vite';

export type IgraConfig = {
  root?: string;
  main?: string;
  sketchesDir?: string;
  assetsDir?: string;
  outDir?: string;
  port?: number;
  host?: string | boolean;
  open?: boolean;
  resolveTSPaths?: boolean;
  backend?: {
    port?: number;
    host?: string;
  };
  viteOptions?: UserConfig;
  defaults?: SketchSettings & {
    options?: SketchOptions;
  };
};

export const IgraConfig: IgraConfig = {
  sketchesDir: 'sketches',
  port: 1337,
  open: false,
  host: true,
  resolveTSPaths: true,
  assetsDir: 'assets',
  backend: {
    port: 13373,
  },
  viteOptions: {
    clearScreen: false,
    root: './',
    mode: 'development',
    appType: 'mpa',
    publicDir: false,
    plugins: [],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: true,
      chunkSizeWarningLimit: 5000,
      assetsInlineLimit: 1,
    },
    resolve: {},
    server: {
      port: 1337,
      open: false,
      host: true,
      origin: '*', // Allow all connections
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
      cors: {
        exposedHeaders: [
          'Cross-Origin-Embedder-Policy',
          'Cross-Origin-Opener-Policy',
        ],
      },
    },
    preview: {
      port: 1337,
      host: true,
      open: false,
    },
    css: {
      preprocessorOptions: {
        sass: {} as SassPreprocessorOptions,
      },
    },
    optimizeDeps: {
      include: ['**/*.scss'],
      exclude: ['@mapbox'],
    },
    define: {
      __VITE: true,
    },
  },
};

export type IgraInlineConfig = Omit<IgraConfig, 'viteOptions'> & {
  viteOptions?: InlineConfig;
};
export const IgraInlineConfig: IgraInlineConfig = d(IgraConfig, {
  viteOptions: {
    configFile: false,
  },
});
