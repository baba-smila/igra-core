import { d } from '@igrajs/core/defaults.js';
import { SketchOptions } from '@igrajs/core/runtime/types/SketchOptions.js';
import { SketchSettings } from '@igrajs/core/types/index.js';
import { OutgoingHttpHeaders } from 'http';
import type {
  InlineConfig as ViteInlineConfig,
  SassPreprocessorOptions,
  UserConfig,
  CorsOptions,
} from 'vite';
export type { ConfigEnv, UserConfig } from 'vite';

export type Config = {
  root?: string;
  mainSketch?: string;
  sketchesDir?: string;
  assetsDir?: string;
  outDir?: string;
  port?: number;
  host?: string | boolean;
  base?: string;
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

export const serverOutgoingHeaders: OutgoingHttpHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': '*',
  'Access-Control-Allow-Headers': '*',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'Content-Security-Policy':
    // script-src-elem governs AudioWorklet module loads — blob: is required for the BPM analyzer worklet
    "default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; script-src * data: blob: 'unsafe-inline' 'unsafe-eval'; script-src-elem * data: blob: 'unsafe-inline'; connect-src *; style-src * data: blob: 'unsafe-inline'; img-src * data: blob:; font-src * data: blob:; media-src * data: blob:; worker-src * data: blob:",
};

export const serverCorsOptions: CorsOptions = {
  exposedHeaders: [
    'Content-Security-Policy',
    'Cross-Origin-Embedder-Policy',
    'Cross-Origin-Opener-Policy',
    'Cross-Origin-Resource-Policy',
    'Access-Control-Allow-Origin',
    'Access-Control-Allow-Methods',
    'Access-Control-Allow-Headers',
  ],
};

export const Config: Config = {
  sketchesDir: 'sketches',
  assetsDir: 'assets',
  port: 1337,
  open: false,
  host: true,
  resolveTSPaths: true,
  backend: {
    port: 13373,
  },
  viteOptions: {
    clearScreen: false,
    root: './',
    mode: 'development',
    appType: 'mpa',
    publicDir: false,
    plugins: [
      {
        name: 'mediapipe-umd-compat',
        enforce: 'pre',
        transform(code, id) {
          if (
            id.includes('@tensorflow-models/pose-detection') &&
            id.endsWith('pose-detection.esm.js')
          ) {
            return code.replace(
              'import{Pose as t}from"@mediapipe/pose";',
              'const t = globalThis.Pose;',
            );
          }
          if (
            id.includes('@tensorflow-models/body-segmentation') &&
            id.endsWith('body-segmentation.esm.js')
          ) {
            return code.replace(
              'import{SelfieSegmentation as A}from"@mediapipe/selfie_segmentation";',
              'const A = globalThis.SelfieSegmentation;',
            );
          }
        },
      },
    ],
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: 5000,
      assetsInlineLimit: 1,
    },
    resolve: {},
    server: {
      port: 1337,
      open: false,
      host: true,
      origin: '*', // Allow all connections
      headers: serverOutgoingHeaders,
      cors: serverCorsOptions,
    },
    preview: {
      port: 1337,
      open: false,
      host: true,
      headers: serverOutgoingHeaders,
      cors: serverCorsOptions,
    },
    css: {
      preprocessorOptions: {
        sass: {} as SassPreprocessorOptions,
      },
    },
    optimizeDeps: {
      include: ['**/*.scss'],
      exclude: [
        '@mapbox',
        '@tensorflow-models/pose-detection',
        '@tensorflow-models/body-segmentation',
      ],
    },
    define: {
      __VITE: true,
    },
  },
};

export type InlineConfig = Omit<Config, 'viteOptions'> & {
  viteOptions?: ViteInlineConfig;
};
export const InlineConfig: InlineConfig = d(Config, {
  viteOptions: {
    configFile: false,
  },
});
