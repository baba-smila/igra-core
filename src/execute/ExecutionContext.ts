import path from 'path';
import * as fs from 'fs';
import {
  dirIndexObject,
  findClosest,
  findInDir,
  forwardSlashes,
  ifExists,
  metaDirFile,
} from '@igrajs/core/file.js';
import { InlineConfig } from '@igrajs/core/config/Config.js';
import { importDefless, importTS } from './module.js';
import { logger, onConsoleMessage } from './logger.js';
import { IGRA_ASSETS, PACKAGE } from '@igrajs/core/const.js';
import { createMpaPlugin, Page, RewriteRule } from 'vite-plugin-virtual-mpa';
import { defaults } from '@igrajs/core/defaults.js';
import { CLICommand, CLIInput } from './cli/types.js';
import { merge } from '@igrajs/core/merge.js';
import json5 from 'json5';
import { mapObject } from '@igrajs/core/object.js';
import { isIgraDev } from '@igrajs/core/execute/dev.js';
import { LogLevel, PluginOption, ViteDevServer } from 'vite';
import * as vite from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fsWatch, { FSWatcher } from 'chokidar';
import { multipleAssets } from './multipleAssets/index.js';
import events from 'events';
import { forever } from '../misc.js';
import { STRINGS } from './strings.js';
import { sep } from 'path';
import { sep as posixSep } from 'path/posix';
import _ from 'lodash';

events.defaultMaxListeners = 0;

const PATTERNS = {
  CONFIG: 'igra.config.{ts,js,json}',
  RCONTROL: 'rcontrol.{ts,js}',
  ENTRY: '{index,main,[name]}.{ts,js}',
};

const PATHS = {
  IGRA_ASSETS: 'assets',
};

const { __dirname } = metaDirFile(import.meta.url);

type Paths = {
  current: string;
  core: {
    root: string;
    script: string;
    runtime: string;
    modules: string;
    cli: string;
    assets: string;
    index: string;
    rcontrol: string;
  };
  dev: {
    root: string;
    dist: string;
  };
  project: {
    root: string;
    modules: string;
    config: string;
    assets: string;
    src: string;
    sketches: string;
  };
};

type IObjectAssets = {
  input: string;
  output: string;
  watch?: boolean;
  flatten?: boolean;
};

const restartOnConsoleMessages = ['Pre-transform'];

export class ExecutionContext {
  //#region Fields
  cli: {
    command: CLICommand;
    input: CLIInput;
  };
  config: InlineConfig;
  baseConfig: InlineConfig;
  fullConfig: InlineConfig;
  paths: Paths;
  mainSketch: string;
  sketches: { [path: string]: string };
  inline: boolean;
  isIgraDev: boolean;
  debug: boolean;
  //#endregion

  //#region Initialization
  // Basically settings the args
  init(): void;
  init(config: InlineConfig): void;
  init(cliCommand: CLICommand, cliInput: CLIInput): void;
  init(...args: any[]): void {
    // Parse arguments
    if (args.length) {
      if (typeof args[0] == 'string') {
        const [cliCommand, cliInput] = args;
        this.cli = {
          command: cliCommand as any,
          input: cliInput,
        };
      } else this.config = args[0];
    }
  }
  //#endregion

  //#region Main context load
  private async load() {
    // Basic paths
    let projectRoot =
      (this.cli.input?.flags?.project && path.resolve(this.cli.input.flags.project)) ||
      process.cwd();
    const projectPackageJson = findClosest(projectRoot, 'package.json');

    this.inline = !this.cli;
    this.paths = {
      current: projectRoot,
      project: {
        root: projectPackageJson && path.dirname(projectPackageJson[0]),
      },
      core: {},
    } as Paths;

    // Determine if in igra's dev environment
    this.isIgraDev =
      !this.cli?.input?.flags?.noDev &&
      this.paths.project.root &&
      (await isIgraDev(import.meta.url));

    // Is debug mode?
    this.debug = this.cli?.input?.flags?.debug;

    // Load igra config
    await this.loadConfig();

    // Load paths
    this.loadPaths();

    // Initialize context
    // ------------------
    // ORDER IS IMPORTANT
    // ------------------

    // Developer config - for igra's dev environment
    this.setDevConfig();

    // From CLI flags
    this.setFlagConfig();

    // Igra overrides
    this.setConfigOverrides();

    // Validate context - throw errors if something is missing
    this.validate();

    // Load sketch entries
    this.loadSketches();

    // Custom logger for vite
    this.config.viteOptions.customLogger = logger;

    // Initialize multiple asset dirs - igra's and project's
    await this.initAssetDirs();

    // Init react
    this.initReact();

    // Define sketch pages and routes
    this.initSketches();

    // Initialize vite hooks
    this.initViteHooks();

    // CORS
    this.initCorsCorp();

    // Resolve TS paths
    await this.resolveTSPaths();

    // Alias react packages to core's node_modules (must run after resolveTSPaths)
    this.initReactPaths();

    // Echo debug information if debug flag is set
    if (this.debug) {
      if (this.cli) {
        process.stdout.write('CLI Input: ');
        console.dir(this.cli.input);
      }

      console.log('Execution context: ');
      console.dir(this, { depth: null });
    }

    this.createWatchers();

    await this.setEnvVars();

    return this;
  }
  initReact() {
    this.config.viteOptions.plugins.push(tailwindcss(), react());
  }

  private initReactPaths() {
    const { core } = this.paths;
    if (!core.modules) return;

    const r = (pkg: string) => path.resolve(core.modules, pkg);

    // Explicit aliases for every known react entry point (more-specific first
    // to avoid the bare `react` key swallowing sub-path imports via prefix match).
    const reactAliases: Record<string, string> = {
      'react/jsx-dev-runtime': r('react/jsx-dev-runtime.js'),
      'react/jsx-runtime': r('react/jsx-runtime.js'),
      'react-dom/client': r('react-dom/client.js'),
      'react-dom/server': r('react-dom/server.js'),
      'react-dom': r('react-dom/index.js'),
      'react': r('react/index.js'),
    };

    // Spread existing aliases after so project aliases always win.
    const existing = (this.config.viteOptions.resolve?.alias as Record<string, string>) ?? {};
    this.config.viteOptions.resolve.alias = { ...reactAliases, ...existing };

    // Allow Vite's dev server to serve files from core's root (covers src/ and node_modules/)
    // and the project root. Setting fs.allow explicitly overrides Vite's auto-detection, so
    // we must include all necessary roots here.
    const { server } = this.config.viteOptions;
    server.fs ??= {};
    server.fs.allow ??= [];
    (server.fs.allow as string[]).push(
      core.root,                        // covers core/src, core/node_modules, etc.
      this.paths.project.root,          // covers the sketch project
    );
  }

  initCorsCorp() {
    this.config.viteOptions.plugins.push({
      name: 'isolation',
      configureServer(server) {
        server.middlewares.use((_req, res, next) => {
          res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
          res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
          next();
        });
      },
    });
  }
  //#endregion

  //#region Environment variables
  async setEnvVars() {
    const { define } = this.config.viteOptions;

    define.CONFIG = this.baseConfig;

    if (this.config.defaults) define.DEFAULTS = this.config.defaults;

    if (this.paths.project.assets) {
      define.ASSETS = await dirIndexObject(this.paths.project.assets, this.paths.project.root, {
        rootSlash: true,
      });

      // Replace all slashes to foreward slashes for cross-platform compatibility
      // define.ASSETS = JSON.parse(JSON.stringify(define.ASSETS).replaceAll('\\', '/'));
    }
  }
  //#endregion

  //#region Execute & run servers
  private _firstLoad = true;
  private async execute<T>(
    action: () => Promise<T>,
    watch: boolean,
    dispose: (instance: T) => void,
  ) {
    do {
      try {
        await this.load(); // Reload context
        const instance = await action(); // Run action
        if (!this._firstLoad) logger.info(STRINGS.RELOADED);
        this._firstLoad = false;
        if (watch)
          await this.watchForChanges(); // Wait for changes
        else await forever(); // Wait forever (or until ctrl+c or whatever)
        dispose(instance); // Dispose action instance
      } catch (error: any) {
        logger.error(STRINGS.AN_ERROR_OCCURED);
        logger.error(`\n${error.message}${!error.cause ? '' : `\n${error.cause}`}`);
        logger.info(STRINGS.WAITING_FOR_CHANGES);
        await this.watchForChanges(); // Wait for changes
        await this.execute(action, watch, dispose); // Retry execution
      }
    } while (true);
  }

  async runDevServer() {
    await this.execute(
      async () => {
        const server = await vite.createServer(this.config.viteOptions);

        await server.listen();

        this.printUrls(server);
        this.printSketches();

        return server;
      },
      true,
      (server) => {
        server.watcher.close();
        server.close();
      },
    );
  }

  async runServer() {
    // TODO: Check production run
    await this.execute(
      async () => await vite.preview(this.config.viteOptions),
      false,
      (server) => server.close(),
    );
  }
  //#endregion

  //#region Watch (FS & console messages)
  private _watch = true;
  private _watcher: FSWatcher;
  private _reloadPending = false;
  private _watchStamp = Date.now();
  private _lastWatchChange: string = null;

  private createWatchers() {
    if (this._watcher) return;

    this._watcher = fsWatch
      .watch([this.paths.project.sketches, this.paths.project.assets, this.paths.project.config], {
        ignoreInitial: true,

        awaitWriteFinish: {
          stabilityThreshold: 500,
          pollInterval: 50,
        },
      })
      .on('all', (event, path) => {
        if (!this._watch) return;

        // Watch sketches folder changes
        // File structure only - code changes are monitored by vite
        if (
          path.toString().includes(this.paths.project.sketches) &&
          event.in('add', 'addDir', 'unlink', 'unlinkDir')
        )
          this.onWatchChange('sketches');

        // Watch config changes
        // If user creates a config - he will need to restart
        if (this.paths.project.config && path == this.paths.project.config && event == 'change')
          this.onWatchChange('config');

        // Watch assets changes
        // All types of changes
        if (this.paths.project.assets && path.startsWith(this.paths.project.assets))
          this.onWatchChange('assets');
      });

    onConsoleMessage.subscribe((msg) => {
      if (restartOnConsoleMessages.some((m) => msg.includes(m))) {
        this._reloadPending = true;
      }
    });
  }

  private onWatchChange(whatChanged: string) {
    this.suspendWatch();
    this._lastWatchChange = whatChanged;
    this._watchStamp = Date.now();
  }

  private suspendWatch() {
    this._watch = false;
    setTimeout(() => {
      this._watch = true;
    }, 500);
  }

  private watchForChanges() {
    this._lastWatchChange = null;
    return new Promise<void>((resolve) => {
      const lastTimestamp = this._watchStamp;
      const interval = setInterval(() => {
        if (this._watchStamp > lastTimestamp || this._reloadPending) {
          clearInterval(interval);
          resolve();
        }
      }, 200);
    });
  }
  //#endregion

  //#region Validation
  // Throws errors if something is missing
  validate() {
    const { core, project } = this.paths;

    // Validate paths
    if (!project.root) throw new Error(STRINGS.NOT_A_PROJECT);
    if (!core.root) throw new Error(STRINGS.CORE_NOT_FOUND);
    if (!project.src) throw new Error(STRINGS.SRC_NOT_FOUND);
    if (!project.sketches) throw new Error(STRINGS.SKETCHES_DIR_NOT_FOUND(this.config.sketchesDir));
  }
  //#endregion

  //#region Load config
  private async loadConfig() {
    const { project } = this.paths;

    // Determine config path - if exists
    project.config =
      (this.cli.input?.flags.config && // From CLI --config flag
        ifExists(this.cli.input?.flags.config)) ||
      (this.config?.viteOptions?.configFile && // From inline config
        ifExists(this.cli.input?.flags.config)) ||
      findInDir(project.root, PATTERNS.CONFIG)[0]; // According to patterns in project root

    if (!project.config) this.config = {};
    else {
      try {
        let config: any;
        if (project.config.endsWith('.ts')) {
          config = await importTS(project.config, true);
        } else config = await importDefless(project.config, true);

        if (config instanceof Promise) config = await config;

        this.config = config.default;
      } catch (error) {
        throw new Error(STRINGS.LOAD_CONFIG_FAILED(project.config), {
          cause: error,
        });
      }
    }

    // Merge defaults
    defaults(this.config, InlineConfig);

    // Keep a base copy of the config before modifications
    this.baseConfig = _.cloneDeep(this.config);
  }
  //#endregion

  //#region Vite hooks
  private initViteHooks() {
    const plugin: PluginOption = {
      name: 'hooks',
      configResolved: (config) => {
        this.fullConfig = config as any;
      },
    };

    this.config.viteOptions.plugins.push(plugin);
  }
  //#endregion

  //#region TypeScript related
  private async resolveTSPaths() {
    if (!this.config.resolveTSPaths) return;

    this.config.viteOptions.resolve.alias = {
      '@': this.paths.project.src,
    };

    try {
      const tsConfig = await this.loadTSConfig();

      if (!tsConfig) return;

      const paths = tsConfig.compilerOptions?.paths;

      if (!paths) return;

      const vitePaths = mapObject(
        paths,
        (key, value) =>
          value[0] &&
          !value[0].endsWith('*') && [key, path.resolve(this.paths.project.src, value[0])],
      );

      this.config.viteOptions.resolve.alias = merge(
        {},
        vitePaths,
        this.config.viteOptions.resolve?.alias,
      );
    } catch {}
  }

  private async loadTSConfig() {
    // Load tsconfig.json following it's extends property to other tsconfigs
    const tsConfigPath = findInDir(this.paths.project.root, 'tsconfig.json')[0];

    if (!tsConfigPath) return;

    return loadWithExtends(tsConfigPath);

    async function loadWithExtends(tsConfigPath: string) {
      // const tsConfig = (
      //   await importDefless(tsConfigPath, { with: { type: 'json' } })
      // ).default;

      const tsConfig = json5.parse(fs.readFileSync(tsConfigPath, 'utf-8'));

      if (tsConfig.extends) {
        const extendsPath = path.resolve(path.dirname(tsConfigPath), tsConfig.extends);
        const extension = await loadWithExtends(extendsPath);

        return merge({}, extension, tsConfig);
      }

      return tsConfig;
    }
  }
  //#endregion

  //#region Assets related
  private async initAssetDirs() {
    const { viteOptions } = this.config;

    if (!this.paths.core.assets) throw new Error(STRINGS.ASSETS_NOT_FOUND);

    const assetDirs: IObjectAssets[] = [
      {
        input: forwardSlashes(`${this.paths.core.assets}/**`),
        output: `/${IGRA_ASSETS}`,
        watch: true,
        flatten: false,
      },
    ];

    if (this.paths.project.assets) {
      assetDirs.push({
        input: forwardSlashes(`${this.paths.project.assets}/**`),
        output: `/${this.config.assetsDir}`,
        watch: true,
        flatten: false,
      });
    }

    // Disable vite's publicDir - using multipleAssets plugin instead
    viteOptions.publicDir = false;
    viteOptions.plugins.push(multipleAssets(assetDirs));
  }
  //#endregion

  //#region Config setting
  private setConfigOverrides() {
    const {
      viteOptions,
      viteOptions: { server, preview },
    } = this.config;

    if (this.config.port) server.port = preview.port = this.config.port;
    if (this.config.host) server.host = preview.host = this.config.host;
    if (this.config.open) server.open = preview.open = this.config.open;

    if (this.config.root) viteOptions.root = this.config.root;
    if (this.config.outDir) viteOptions.build.outDir = this.config.outDir;

    // Open browser only on first load
    if (!this._firstLoad) preview.open = server.open = false;
  }

  private setDevConfig() {
    if (this.isIgraDev) {
      const { dev } = this.paths;
      // Set root to igra's root if in igra's dev environment
      this.config.root = dev.root;
      // // Set outDir to sketches/dist if in igra's dev environment
      this.config.outDir = dev.dist;
    }
  }

  private setFlagConfig() {
    const flags = this.cli.input?.flags;
    if (flags) {
      const { server, preview } = this.config.viteOptions;
      const { viteOptions } = this.config;

      // General
      if (flags.logLevel) viteOptions.logLevel = flags.logLevel as LogLevel;
      if (flags.mode) viteOptions.mode = flags.mode;
      if (flags.root) viteOptions.root = flags.root;
      if (flags.base) viteOptions.base = flags.base;

      // Server
      if (flags.port) server.port = preview.port = flags.port;
      if (flags.host) server.host = preview.host = flags.host;
      if (flags.open) server.open = preview.open = true;
      if (flags.strictPort) server.strictPort = preview.strictPort = true;
    }
  }
  //#endregion

  //#region Sketches
  private sketchRelativePath(filePath: string) {
    return `/${forwardSlashes(path.relative(this.config.viteOptions.root, filePath))}` as any;
  }

  private initSketches() {
    const pages: Page[] = [];
    const routes: RewriteRule = [];

    for (let [routePath, entry] of Object.entries(this.sketches)) {
      pages.push({
        name: routePath.replaceAll('/', '#'),
        filename: `${routePath}/index.html`,
        entry: this.sketchRelativePath(entry),
      });

      routes.push({
        from: new RegExp(`^/${routePath}$`),
        to: `/${routePath}/index.html`,
      });
    }

    // Determine main entry - first sketch or according to CLI args or config
    const firstSketch = Object.entries(this.sketches)[0];
    const mainSketchId = this.cli?.input?.args?.['sketch'] ?? this.config.main;
    let mainSketch: [string, string] = firstSketch;
    if (mainSketchId) {
      if (this.sketches[mainSketchId]) {
        mainSketch = [mainSketchId, this.sketches[mainSketchId]];
      } else {
        logger.warn(
          `Configured main sketch '${mainSketchId}' not found, opting to first sketch '${firstSketch[0]}' instead.`,
        );
      }
    }

    const [mainPath] = mainSketch;
    routes.push({
      from: /^\/$/,
      to: `/${mainPath}/index.html`,
    });

    this.mainSketch = mainPath;

    // Remote control
    pages.push({
      name: '_rc',
      entry: this.sketchRelativePath(this.paths.core.rcontrol),
    });

    this.config.viteOptions.plugins.push(
      createMpaPlugin({
        htmlMinify: false,
        template: this.paths.core.index as any,
        rewrites: routes,
        pages: pages,
      }) as any,
    );
  }

  private loadSketches() {
    this.sketches = this.scanForSketches(this.paths.project.sketches);

    if (Object.entries(this.sketches).length === 0)
      throw new Error(STRINGS.SKETCHES_NOT_FOUND(this.config.sketchesDir));
  }

  // TODO: Add support for single sketch files
  private scanForSketches(dir: string, recursive = true) {
    const entries: { [route: string]: string } = {};
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
      if (item.isDirectory()) {
        const fullPath = path.join(dir, item.name);
        const relativePath = path.relative(this.paths.project.sketches, fullPath);

        if (recursive) Object.assign(entries, this.scanForSketches(fullPath));

        const entry = findInDir(fullPath, PATTERNS.ENTRY.replace('[name]', item.name));

        if (!entry[0]) continue;

        entries[this.replacePosixSep(relativePath)] = entry[0];
      }
    }

    return entries;
  }

  replacePosixSep(value: string) {
    return value.replaceAll(sep, posixSep);
  }

  private _printedUrls = false;
  private printUrls(server: ViteDevServer) {
    if (!this._printedUrls) {
      server.printUrls();
      logger.info('');
      this._printedUrls = true;
    }
  }

  private printSketches() {
    if (
      this._lastWatchChange
      // && !this._lastWatchChange.in('sketches', 'config')
    )
      return;

    logger.info(`${STRINGS.MAIN_SKETCH}: ${this.mainSketch}`);
    logger.info(`${STRINGS.SKETCHES}: ${Object.keys(this.sketches).join(', ')}`);
  }
  //#endregion

  //#region Paths
  private loadPaths() {
    // User related
    this.loadProjectPaths();
    // System related
    this.loadCorePaths();

    if (this.isIgraDev) this.loadDevPaths();

    // if (isWindows) this.windowsPaths();
  }

  // private windowsPaths() {
  //   // Windows requires file:// for paths in node
  //   // We are also replacing all slashes with backslashes
  //   function applyChanges(obj) {
  //     for (const key in obj) {
  //       const obj = this.paths[key];
  //       for (const key in obj) {
  //         if (typeof obj[key] == 'string')
  //           obj[key] = this.windowsFilePath(obj, key);
  //         else applyChanges(obj[key]);
  //       }
  //     }
  //   }

  //   applyChanges(this.paths);
  // }

  private loadProjectPaths() {
    const { project } = this.paths;
    // Src
    project.src = ifExists(path.resolve(project.root, 'src'));
    project.sketches = ifExists(path.join(project.src, this.config.sketchesDir));
    // Node modules
    project.modules = this.inline ? null : ifExists(path.resolve(project.root, 'node_modules'));
    project.assets = ifExists(
      path.resolve(project.root, this.config?.assetsDir ?? PATHS.IGRA_ASSETS),
    );
  }

  private loadCorePaths() {
    const { core, project } = this.paths;

    const scriptRoot = path.resolve(__dirname.split(/(src|dist)/)[0]);
    core.root = this.isIgraDev ? scriptRoot : findInDir(project.modules, PACKAGE.name)[0];

    if (core.root) {
      core.cli = this.inline ? null : scriptRoot;
      core.modules = ifExists(path.resolve(core.root, 'node_modules'));
      core.script =
        ifExists(path.resolve(core.root, 'src')) ??
        ifExists(path.resolve(core.root, 'dist/core/src'));
      core.runtime = core.script && `${core.script}/runtime`;
      core.rcontrol = core.runtime && findInDir(core.runtime, PATTERNS.RCONTROL)[0];
      core.index = ifExists(path.resolve(core.root, 'index.html'));
      core.assets = ifExists(path.resolve(core.root, 'assets'));
    }
  }

  private loadDevPaths() {
    const dev = (this.paths.dev = {} as any);

    dev.root = path.dirname(this.paths.core.root);
    dev.dist = path.join(dev.root, path.basename(this.paths.project.root), 'dist');
  }
  //#endregion
}

export async function createExecutionContext();
export async function createExecutionContext(cliCommand: string, cliInput: CLIInput);
export async function createExecutionContext(config: InlineConfig);
export async function createExecutionContext(...args: any[]) {
  if (args[0] instanceof ExecutionContext) return args[0];

  const context = new ExecutionContext();

  (context.init as Function).call(context, ...args);

  return context;
}
