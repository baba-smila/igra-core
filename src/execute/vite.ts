import path from 'node:path';
import { createMpaPlugin, Page, RewriteRule } from 'vite-plugin-virtual-mpa';
import type { Connect, PluginOption, ResolvedConfig, UserConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import tailwindcss from '@tailwindcss/vite';
import { InlineConfig, serverOutgoingHeaders } from '@igrajs/core/config/Config.js';
import { IGRA_ASSETS } from '@igrajs/core/const.js';
import { forwardSlashes } from '@igrajs/core/file.js';
import { multipleAssets } from './multipleAssets/index.js';
import { IObjectAssets } from './multipleAssets/types.js';
import { logger } from './logger.js';
import Parser from 'tree-sitter';
import TypeScript from 'tree-sitter-typescript';
import JavaScript from 'tree-sitter-javascript';

type Sketches = Record<string, string>;

type ViteSetup = {
  config: InlineConfig;
  core: {
    root: string;
    modules: string;
    assets: string;
    index: string;
  };
  project: {
    root: string;
    assets?: string;
  };
  sketches: Sketches;
  mainSketchId?: string;
  onConfigResolved: (config: ResolvedConfig) => void;
  addServerOutgoingHeaders: (middlewares: Connect.Server) => void;
};

export function configureVite({
  config,
  core,
  project,
  sketches,
  mainSketchId,
  onConfigResolved,
  addServerOutgoingHeaders,
}: ViteSetup): [string, string] {
  const { viteOptions } = config;
  viteOptions.customLogger = logger;
  viteOptions.publicDir = false;

  configureVueResolution(viteOptions, core, project.root);
  const optimizeDeps = (viteOptions.optimizeDeps ??= {});
  optimizeDeps.exclude = [...new Set([...(optimizeDeps.exclude ?? []), '@igrajs/core'])];
  optimizeDeps.include = [
    ...new Set([
      ...(optimizeDeps.include ?? []),
      ...['tone', 'p5', 'lodash', 'jquery', 'recordrtc', 'eventemitter3', 'svgcanvas', 'uniqolor'].map(
        (dependency) => `@igrajs/core > ${dependency}`,
      ),
    ]),
  ];

  const assetDirs: IObjectAssets[] = [
    {
      input: forwardSlashes(`${core.assets}/**`),
      output: `/${IGRA_ASSETS}`,
      watch: true,
      flatten: false,
    },
  ];

  if (project.assets) {
    assetDirs.push({
      input: forwardSlashes(`${project.assets}/**`),
      output: `/${config.assetsDir}`,
      watch: true,
      flatten: false,
    });
  }

  const { plugin: pagesPlugin, mainSketch } = createPagesPlugin(
    sketches,
    mainSketchId,
    core.index,
    viteOptions.root ?? project.root,
  );

  viteOptions.plugins.push(
    multipleAssets(assetDirs),
    tailwindcss(),
    vue(),
    vueJsx(),
    pagesPlugin,
    {
      name: 'hooks',
      configResolved: onConfigResolved,
    },
    createSketchArgHmrPlugin(sketches),
    {
      name: 'injectHeaders',
      configureServer(server) {
        addServerOutgoingHeaders(server.middlewares);
      },
      configurePreviewServer(server) {
        addServerOutgoingHeaders(server.middlewares);
      },
    },
  );

  return mainSketch;
}

function configureVueResolution(
  viteOptions: UserConfig,
  core: ViteSetup['core'],
  projectRoot: string,
) {
  const resolveOptions = (viteOptions.resolve ??= {});
  const aliases = resolveOptions.alias ?? [];
  resolveOptions.alias = [
    ...(Array.isArray(aliases)
      ? aliases
      : Object.entries(aliases).map(([find, replacement]) => ({ find, replacement }))),
    {
      find: /^vue$/,
      replacement: path.resolve(core.modules, 'vue/dist/vue.runtime.esm-bundler.js'),
    },
  ];
  resolveOptions.dedupe = [...new Set([...(resolveOptions.dedupe ?? []), 'vue'])];

  const server = (viteOptions.server ??= {});
  const fsOptions = (server.fs ??= {});
  const allowedRoots = (fsOptions.allow ??= []);
  fsOptions.allow = [...allowedRoots, core.root, projectRoot];
}

function createPagesPlugin(
  sketches: Sketches,
  mainSketchId: string | undefined,
  template: string,
  viteRoot: string,
) {
  const pages: Page[] = [];
  const routes: RewriteRule = [];

  for (const [routePath, entry] of Object.entries(sketches)) {
    pages.push({
      name: routePath.replaceAll('/', '#'),
      filename: `${routePath}/index.html`,
      entry: `/${forwardSlashes(path.relative(viteRoot, entry))}`,
    });

    routes.push({
      from: new RegExp(`^/${routePath}$`),
      to: `/${routePath}/index.html`,
    });
  }

  const firstSketch = Object.entries(sketches)[0];
  if (!firstSketch) throw new Error('Cannot configure Vite without a sketch entry.');

  let mainSketch = firstSketch;
  if (mainSketchId) {
    if (sketches[mainSketchId]) mainSketch = [mainSketchId, sketches[mainSketchId]];
    else
      logger.warn(
        `Configured main sketch '${mainSketchId}' not found, opting to first sketch '${firstSketch[0]}' instead.`,
      );
  }

  routes.push({
    from: /^\/$/,
    to: `/${mainSketch[0]}/index.html`,
  });

  return {
    mainSketch,
    plugin: createMpaPlugin({
      htmlMinify: false,
      template: template as `${string}.html`,
      rewrites: routes,
      pages,
    }) as PluginOption,
  };
}

function createSketchArgHmrPlugin(sketches: Sketches): PluginOption {
  const sketchEntries = new Set(
    Object.values(sketches).map((entry) => forwardSlashes(path.resolve(entry))),
  );

  return {
    name: 'sketch-arg-hmr',
    enforce: 'post',
    apply: 'serve',
    transform(code, id) {
      const resolved = forwardSlashes(path.resolve(id));
      if (!sketchEntries.has(resolved)) return;

      const finalCode = modifySketchCode(code, id.endsWith('.ts')) || code;

      return {
        code: `${finalCode}\nif (import.meta.hot) {\n  import.meta.hot.data.igraSketchLoaded = true;\n  import.meta.hot.accept();\n}\n`,
        map: null,
      };
    },
  };
}

function modifySketchCode(code: string, ts: boolean) {
  const parser = new Parser();
  parser.setLanguage(ts ? TypeScript.typescript : JavaScript);

  const tree = parser.parse(code);
  const sketchCall = tree.rootNode.descendantsOfType('call_expression').find((node) => {
    const fn = node.childForFieldName('function');
    return fn?.text == 'sketch';
  });

  if (!sketchCall) return false;

  const fnNode = sketchCall.childForFieldName('function');
  if (!fnNode) return false;

  return (
    code.slice(0, fnNode.startIndex) +
    '(import.meta.hot?.data.igraSketchLoaded ? window.UPDATE_SKETCH_HMR : sketch)' +
    code.slice(fnNode.endIndex)
  );
}
