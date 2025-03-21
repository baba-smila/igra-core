<<<<<<< HEAD
import path from 'path';
import * as fs from 'fs';
import {
  dirIndexObject,
  findClosest,
  findInDir,
  forwardSlashes,
  ifExists,
  metaDirFile,
  fileUrlIfWindows,
} from '@core/file.js';
import { IgraInlineConfig } from '@core/config/IgraConfig.js';
import { ParserOutput as CLIInput } from '@oclif/core/interfaces';
import { importTS } from './module.js';
import customLogger from './logger.js';
import { IGRA_ASSETS, PACKAGE } from '@core/const.js';
import { createMpaPlugin, Page, RewriteRule } from 'vite-plugin-virtual-mpa';
import { defaults } from '@core/defaults.js';
import { CLICommand } from './commands.js';
import { ERRORS } from '@core/execute/errors.js';
import { merge } from '@core/merge.js';
import json5 from 'json5';
import { mapObject } from '@core/object.js';
import { isIgraDev } from '@core/execute/dev.js';
import { PluginOption } from 'vite';
import { DynamicPublicDirectory as viteMultipleAssets } from 'vite-multiple-assets';
import * as vite from 'vite';
import chokidar, { FSWatcher } from 'chokidar';
import { isWindows } from '@core/internal/state.js';

const PATTERNS = {
  CONFIG: 'igra.config.{ts,js,json}',
  RCONTROL: 'rcontrol.{ts,js}',
  ENTRY: '{index,main,[name]}.{ts,js}',
};

const PATHS = {
  IGRA_ASSETS: 'assets',
};

const BINDED_ASSETS = ['audio', 'video', 'image'];

const { __filename, __dirname } = metaDirFile(import.meta.url);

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
export class ExecutionContext {
  cli: {
    command: CLICommand;
    input: CLIInput;
  };
  config: IgraInlineConfig;
  fullConfig: IgraInlineConfig;
  paths: Paths;
  sketches: { [path: string]: string };
  mainSketch: string;
  inline: boolean;
  isIgraDev: boolean;
  debug: boolean;
  fsWatcher: FSWatcher;
  timestamps: {
    config: number;
    sketches: number;
  } = {
    config: Date.now(),
    sketches: Date.now(),
  };

  init();
  init(config: IgraInlineConfig);
  init(cliCommand: CLICommand, cliInput: CLIInput);
  init(...args: any[]) {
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

  private async load() {
    // Basic paths
    let projectRoot =
      (this.cli.input.flags?.project &&
        path.resolve(this.cli.input.flags?.project)) ||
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
      (this.paths.project.root && isIgraDev(import.meta.url)) ||
      this.cli?.input?.flags?.prod;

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

    // Igra overrides
    this.setConfigOverrides();

    // From CLI flags
    this.setFlagConfig();

    // Validate context - throw errors if something is missing
    this.validate();

    // Load sketch entries
    this.loadSketches();

    // Custom logger for vite
    this.config.viteOptions.customLogger = customLogger;

    // Initialize multiple asset dirs - igra's and project's
    await this.initAssetDirs();

    // Define sketch pages and routes
    this.initSketches();

    // Initialize vite hooks
    this.initViteHooks();

    // Resolve TS paths
    await this.resolveTSPaths();

    // Echo debug information if debug flag is set
    if (this.debug) {
      if (this.cli) {
        process.stdout.write('CLI Arguments: ');
        console.dir(this.cli.input.args);
        process.stdout.write('CLI Flags: ');
        console.dir(this.cli.input.flags);
      }

      console.log('Execution context: ');
      console.dir(this, { depth: null });
    }

    this.createWatcher();

    return this;
  }

  private async execute<T>(
    action: () => Promise<T>,
    dispose: (instance: T) => void,
  ) {
    do {
      await this.load(); // Reload context
      const instance = await action(); // Run action
      await this.watchForChanges(); // Wait for changes
      dispose(instance); // Dispose action instance
    } while (true);
  }

  async runDevServer() {
    await this.execute(
      async () => {
        const server = await vite.createServer(this.config.viteOptions);

        await server.listen();

        server.printUrls();
        this.printSketches();

        return server;
      },
      (server) => server.close(),
    );
  }

  async runServer() {
    // TODO: Check production run
    await this.execute(
      async () => await vite.preview(this.config.viteOptions),
      (server) => server.close(),
    );
  }

  private printSketches() {
    customLogger.info(
      `Loaded sketches: ${Object.keys(this.sketches).join(', ')}`,
    );
    customLogger.info(`Main sketch: ${this.mainSketch}`);
  }

  private _enableWatching = false;
  private createWatcher() {
    if (this.fsWatcher) return;

    this.fsWatcher = chokidar
      .watch(this.paths.project.root, {})
      .on('change', (path) => {
        if (!this._enableWatching) return;
        if (this.paths.project.config && path == this.paths.project.config) {
          customLogger.info('Config changed, restarting...');
          this.timestamps.config = Date.now();
        }
      })
      .on('all', (e, path) => {
        if (!this._enableWatching) return;
        if (!e.in('add', 'addDir', 'unlink', 'unlinkDir')) return;

        if (path.startsWith(this.paths.project.sketches)) {
          customLogger.info('Sketches folder changed, restarting...');
          this.timestamps.sketches = Date.now();

          this.suspendWatch();
        }
      });

    // Start watching after 2 seconds - to avoid initial triggers that for some reason happen
    setTimeout(() => {
      this._enableWatching = true;
    }, 2000);
  }

  private suspendWatch() {
    this._enableWatching = false;
    setTimeout(() => {
      this._enableWatching = true;
    }, 200);
  }

  private watchForChanges() {
    return new Promise<void>((resolve) => {
      const timestamps = { ...this.timestamps };
      const interval = setInterval(() => {
        let changeOccured = false;
        for (const [key, value] of Object.entries(this.timestamps)) {
          if (value !== timestamps[key]) changeOccured = true;
        }

        if (changeOccured) {
          clearInterval(interval);
          resolve();
        }
      }, 500);
    });
  }

  validate() {
    const { core: igra, project } = this.paths;

    // Validate paths
    if (!project.root) throw new Error(ERRORS.NOT_IGRA_PROJECT);
    if (!igra.root) throw new Error(ERRORS.IGRA_NOT_FOUND);
    if (!igra.root) throw new Error(ERRORS.IGRA_NOT_FOUND);
    if (!project.src) throw new Error(ERRORS.SRC_NOT_FOUND);
    if (!project.sketches)
      throw new Error(ERRORS.SKETCHES_DIR_NOT_FOUND(this.config.sketchesDir));
  }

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
          config = await importTS(project.config);
        } else config = await import(project.config);

        if (config instanceof Promise) config = await config;

        this.config = config.default;
      } catch (error) {
        throw new Error(ERRORS.LOAD_CONFIG_FAILED(project.config), {
          cause: error,
        });
      }
    }

    // Merge defaults
    defaults(this.config, IgraInlineConfig);
  }

  private initViteHooks() {
    const plugin: PluginOption = {
      name: 'hooks',
      configResolved: (config) => {
        this.fullConfig = config as any;
      },
    };

    this.config.viteOptions.plugins.push(plugin);
  }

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
          !value[0].endsWith('*') && [
            key,
            path.resolve(this.paths.project.src, value[0]),
          ],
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
        const extendsPath = path.resolve(
          path.dirname(tsConfigPath),
          tsConfig.extends,
        );
        const extension = await loadWithExtends(extendsPath);

        return merge({}, extension, tsConfig);
      }

      return tsConfig;
    }
  }

  private async initAssetDirs() {
    const { viteOptions } = this.config;

    if (!this.paths.core.assets) throw new Error('Igra assets dir not found.');

    const assetDirs: IObjectAssets[] = [
      {
        input: `${this.paths.core.assets}/**`,
        output: `/${IGRA_ASSETS}`,
        watch: true,
        flatten: false,
      },
    ];

    if (this.paths.project.assets) {
      assetDirs.push({
        input: `${this.paths.project.assets}/**`,
        output: `/${this.config.assetsDir}`,
        watch: true,
        flatten: false,
      });
    }

    // FIX: vite-multiple-assets plugin is adding too many watchers - causing a leakage
    // Faulty module - needs to be fixed or changed
    viteOptions.publicDir = false; // Disable vite's publicDir - using vite-multiple-assets plugin
    const multipleAssets = viteMultipleAssets(assetDirs);
    viteOptions.plugins.push(
      // react(), // TODO: Add react support
      multipleAssets,
    );

    await this.setAssetsEnvVar();
  }

  // TODO: Restart on assets change
  async setAssetsEnvVar() {
    if (!this.paths.project.assets) return;

    try {
      this.config.viteOptions.define.ASSETS = await dirIndexObject(
        this.paths.project.assets,
        this.paths.project.root,
        {
          rootSlash: true,
        },
      );
    } catch {}
  }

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
      if (flags.logLevel) viteOptions.logLevel = flags.logLevel;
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

  private entryRelativePath(filePath: string) {
    return `/${forwardSlashes(path.relative(this.config.viteOptions.root, filePath))}` as any;
  }

  private initSketches() {
    const pages: Page[] = [];
    const routes: RewriteRule = [];

    for (const [path, entry] of Object.entries(this.sketches)) {
      pages.push({
        name: path.replaceAll('/', '#'),
        filename: `${path}/index.html`,
        entry: this.entryRelativePath(entry),
      });

      routes.push({
        from: new RegExp(`^/${path}$`),
        to: `/${path}/index.html`,
      });
    }

    // Determine main entry - first sketch or according to CLI args or config
    const firstSketch = Object.entries(this.sketches)[0];
    const mainSketchId = this.cli?.input?.args?.sketch ?? this.config.main;
    let mainSketch: [string, string] = firstSketch;
    if (mainSketchId) {
      if (this.sketches[mainSketchId]) {
        mainSketch = [mainSketchId, this.sketches[mainSketchId]];
      } else {
        customLogger.warn(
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
      entry: this.entryRelativePath(this.paths.core.rcontrol),
    });

    const plugin = this.config.viteOptions.plugins.push(
      createMpaPlugin({
        htmlMinify: false,
        template: this.paths.core.index as any,
        rewrites: routes,
        pages: pages,
      }) as any,
    );
  }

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
    project.sketches = ifExists(
      path.join(project.src, this.config.sketchesDir),
    );
    // Node modules
    project.modules = this.inline
      ? null
      : ifExists(path.resolve(project.root, 'node_modules'));
    project.assets = ifExists(
      path.resolve(project.root, this.config?.assetsDir ?? PATHS.IGRA_ASSETS),
    );
  }

  private loadCorePaths() {
    const { core, project } = this.paths;

    const scriptRoot = path.resolve(__dirname.split(/(src|dist)/)[0]);
    core.root = this.isIgraDev
      ? scriptRoot
      : findInDir(project.modules, PACKAGE.name)[0];

    if (core.root) {
      core.cli = this.inline ? null : scriptRoot;
      core.modules = ifExists(path.resolve(core.root, 'node_modules'));
      core.script =
        ifExists(path.resolve(core.root, 'src')) ??
        ifExists(path.resolve(core.root, 'dist/core/src'));
      core.runtime = core.script && `${core.script}/runtime`;
      core.rcontrol =
        core.runtime && findInDir(core.runtime, PATTERNS.RCONTROL)[0];
      core.index = ifExists(path.resolve(core.root, 'index.html'));
      core.assets = ifExists(path.resolve(core.root, 'assets'));
    }
  }

  private loadDevPaths() {
    const dev = (this.paths.dev = {} as any);

    dev.root = path.dirname(this.paths.core.root);
    dev.dist = path.join(
      dev.root,
      path.basename(this.paths.project.root),
      'dist',
    );
  }

  private loadSketches() {
    this.sketches = this.scanForSketches(this.paths.project.sketches);

    if (Object.entries(this.sketches).length === 0)
      throw new Error(ERRORS.SKETCHES_NOT_FOUND(this.config.sketchesDir));
  }

  private scanForSketches(dir: string, recursive = true) {
    const entries: { [route: string]: string } = {};
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
      if (item.isDirectory()) {
        const fullPath = path.join(dir, item.name);
        const relativePath = path.relative(
          this.paths.project.sketches,
          fullPath,
        );

        if (recursive) Object.assign(entries, this.scanForSketches(fullPath));

        const entry = findInDir(
          fullPath,
          PATTERNS.ENTRY.replace('[name]', item.name),
        );

        if (!entry[0]) continue;

        entries[relativePath] = entry[0];
      }
    }

    return entries;
  }
}

export async function createExecutionContext();
export async function createExecutionContext(
  cliCommand: string,
  cliInput: CLIInput,
);
export async function createExecutionContext(config: IgraInlineConfig);
export async function createExecutionContext(...args: any[]) {
  const context = new ExecutionContext();

  context.init.call(context, ...args);

  return context;
}
=======
import path from 'path';
import * as fs from 'fs';
import {
  dirIndexObject,
  findClosest,
  findInDir,
  forwardSlashes,
  ifExists,
  metaDirFile,
  fileUrlIfWindows,
} from '@core/file.js';
import { IgraInlineConfig } from '@core/config/IgraConfig.js';
import { ParserOutput as CLIInput } from '@oclif/core/interfaces';
import { importTS } from './module.js';
import customLogger from './logger.js';
import { IGRA_ASSETS, PACKAGE } from '@core/const.js';
import { createMpaPlugin, Page, RewriteRule } from 'vite-plugin-virtual-mpa';
import { defaults } from '@core/defaults.js';
import { CLICommand } from './commands.js';
import { ERRORS } from '@core/execute/errors.js';
import { merge } from '@core/merge.js';
import json5 from 'json5';
import { mapObject } from '@core/object.js';
import { isIgraDev } from '@core/execute/dev.js';
import { PluginOption } from 'vite';
import { DynamicPublicDirectory as viteMultipleAssets } from 'vite-multiple-assets';
import * as vite from 'vite';
import chokidar, { FSWatcher } from 'chokidar';
import { isWindows } from '@core/internal/state.js';

const PATTERNS = {
  CONFIG: 'igra.config.{ts,js,json}',
  RCONTROL: 'rcontrol.{ts,js}',
  ENTRY: '{index,main,[name]}.{ts,js}',
};

const PATHS = {
  IGRA_ASSETS: 'assets',
};

const BINDED_ASSETS = ['audio', 'video', 'image'];

const { __filename, __dirname } = metaDirFile(import.meta.url);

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
export class ExecutionContext {
  cli: {
    command: CLICommand;
    input: CLIInput;
  };
  config: IgraInlineConfig;
  fullConfig: IgraInlineConfig;
  paths: Paths;
  sketches: { [path: string]: string };
  mainSketch: string;
  inline: boolean;
  isIgraDev: boolean;
  debug: boolean;
  fsWatcher: FSWatcher;
  timestamps: {
    config: number;
    sketches: number;
  } = {
    config: Date.now(),
    sketches: Date.now(),
  };

  init();
  init(config: IgraInlineConfig);
  init(cliCommand: CLICommand, cliInput: CLIInput);
  init(...args: any[]) {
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

  private async load() {
    // Basic paths
    let projectRoot =
      (this.cli.input.flags?.project &&
        path.resolve(this.cli.input.flags?.project)) ||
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
      (this.paths.project.root && isIgraDev(import.meta.url)) ||
      this.cli?.input?.flags?.prod;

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

    // Igra overrides
    this.setConfigOverrides();

    // From CLI flags
    this.setFlagConfig();

    // Validate context - throw errors if something is missing
    this.validate();

    // Load sketch entries
    this.loadSketches();

    // Custom logger for vite
    this.config.viteOptions.customLogger = customLogger;

    // Initialize multiple asset dirs - igra's and project's
    await this.initAssetDirs();

    // Define sketch pages and routes
    this.initSketches();

    // Initialize vite hooks
    this.initViteHooks();

    // Resolve TS paths
    await this.resolveTSPaths();

    // Echo debug information if debug flag is set
    if (this.debug) {
      if (this.cli) {
        process.stdout.write('CLI Arguments: ');
        console.dir(this.cli.input.args);
        process.stdout.write('CLI Flags: ');
        console.dir(this.cli.input.flags);
      }

      console.log('Execution context: ');
      console.dir(this, { depth: null });
    }

    this.createWatcher();

    return this;
  }

  private async execute<T>(
    action: () => Promise<T>,
    dispose: (instance: T) => void,
  ) {
    do {
      await this.load(); // Reload context
      const instance = await action(); // Run action
      await this.watchForChanges(); // Wait for changes
      dispose(instance); // Dispose action instance
    } while (true);
  }

  async runDevServer() {
    await this.execute(
      async () => {
        const server = await vite.createServer(this.config.viteOptions);

        await server.listen();

        server.printUrls();
        this.printSketches();

        return server;
      },
      (server) => server.close(),
    );
  }

  async runServer() {
    // TODO: Check production run
    await this.execute(
      async () => await vite.preview(this.config.viteOptions),
      (server) => server.close(),
    );
  }

  private printSketches() {
    customLogger.info(
      `Loaded sketches: ${Object.keys(this.sketches).join(', ')}`,
    );
    customLogger.info(`Main sketch: ${this.mainSketch}`);
  }

  private _enableWatching = false;
  private createWatcher() {
    if (this.fsWatcher) return;

    this.fsWatcher = chokidar
      .watch(this.paths.project.root, {})
      .on('change', (path) => {
        if (!this._enableWatching) return;
        if (this.paths.project.config && path == this.paths.project.config) {
          customLogger.info('Config changed, restarting...');
          this.timestamps.config = Date.now();
        }
      })
      .on('all', (e, path) => {
        if (!this._enableWatching) return;
        if (!e.in('add', 'addDir', 'unlink', 'unlinkDir')) return;

        if (path.startsWith(this.paths.project.sketches)) {
          customLogger.info('Sketches folder changed, restarting...');
          this.timestamps.sketches = Date.now();

          this.suspendWatch();
        }
      });

    // Start watching after 2 seconds - to avoid initial triggers that for some reason happen
    setTimeout(() => {
      this._enableWatching = true;
    }, 2000);
  }

  private suspendWatch() {
    this._enableWatching = false;
    setTimeout(() => {
      this._enableWatching = true;
    }, 200);
  }

  private watchForChanges() {
    return new Promise<void>((resolve) => {
      const timestamps = { ...this.timestamps };
      const interval = setInterval(() => {
        let changeOccured = false;
        for (const [key, value] of Object.entries(this.timestamps)) {
          if (value !== timestamps[key]) changeOccured = true;
        }

        if (changeOccured) {
          clearInterval(interval);
          resolve();
        }
      }, 500);
    });
  }

  validate() {
    const { core: igra, project } = this.paths;

    // Validate paths
    if (!project.root) throw new Error(ERRORS.NOT_IGRA_PROJECT);
    if (!igra.root) throw new Error(ERRORS.IGRA_NOT_FOUND);
    if (!igra.root) throw new Error(ERRORS.IGRA_NOT_FOUND);
    if (!project.src) throw new Error(ERRORS.SRC_NOT_FOUND);
    if (!project.sketches)
      throw new Error(ERRORS.SKETCHES_DIR_NOT_FOUND(this.config.sketchesDir));
  }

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
          config = await importTS(project.config);ּ
        } else config = await import(project.config);

        if (config instanceof Promise) config = await config;

        this.config = config.default;
      } catch (error) {
        throw new Error(ERRORS.LOAD_CONFIG_FAILED(project.config), {
          cause: error,
        });
      }
    }

    // Merge defaults
    defaults(this.config, IgraInlineConfig);
  }

  private initViteHooks() {
    const plugin: PluginOption = {
      name: 'hooks',
      configResolved: (config) => {
        this.fullConfig = config as any;
      },
    };

    this.config.viteOptions.plugins.push(plugin);
  }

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
          !value[0].endsWith('*') && [
            key,
            path.resolve(this.paths.project.src, value[0]),
          ],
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
        const extendsPath = path.resolve(
          path.dirname(tsConfigPath),
          tsConfig.extends,
        );
        const extension = await loadWithExtends(extendsPath);

        return merge({}, extension, tsConfig);
      }

      return tsConfig;
    }
  }

  private async initAssetDirs() {
    const { viteOptions } = this.config;

    if (!this.paths.core.assets) throw new Error('Igra assets dir not found.');

    const assetDirs: IObjectAssets[] = [
      {
        input: `${this.paths.core.assets}/**`,
        output: `/${IGRA_ASSETS}`,
        watch: true,
        flatten: false,
      },
    ];

    if (this.paths.project.assets) {
      assetDirs.push({
        input: `${this.paths.project.assets}/**`,
        output: `/${this.config.assetsDir}`,
        watch: true,
        flatten: false,
      });
    }

    // FIX: vite-multiple-assets plugin is adding too many watchers - causing a leakage
    // Faulty module - needs to be fixed or changed
    viteOptions.publicDir = false; // Disable vite's publicDir - using vite-multiple-assets plugin
    const multipleAssets = viteMultipleAssets(assetDirs);
    viteOptions.plugins.push(
      // react(), // TODO: Add react support
      multipleAssets,
    );

    await this.setAssetsEnvVar();
  }

  // TODO: Restart on assets change
  async setAssetsEnvVar() {
    if (!this.paths.project.assets) return;

    try {
      this.config.viteOptions.define.ASSETS = await dirIndexObject(
        this.paths.project.assets,
        this.paths.project.root,
        {
          rootSlash: true,
        },
      );
    } catch {}
  }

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
      if (flags.logLevel) viteOptions.logLevel = flags.logLevel;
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

  private entryRelativePath(filePath: string) {
    return `/${forwardSlashes(path.relative(this.config.viteOptions.root, filePath))}` as any;
  }

  private initSketches() {
    const pages: Page[] = [];
    const routes: RewriteRule = [];

    for (const [path, entry] of Object.entries(this.sketches)) {
      pages.push({
        name: path.replaceAll('/', '#'),
        filename: `${path}/index.html`,
        entry: this.entryRelativePath(entry),
      });

      routes.push({
        from: new RegExp(`^/${path}$`),
        to: `/${path}/index.html`,
      });
    }

    // Determine main entry - first sketch or according to CLI args or config
    const firstSketch = Object.entries(this.sketches)[0];
    const mainSketchId = this.cli?.input?.args?.sketch ?? this.config.main;
    let mainSketch: [string, string] = firstSketch;
    if (mainSketchId) {
      if (this.sketches[mainSketchId]) {
        mainSketch = [mainSketchId, this.sketches[mainSketchId]];
      } else {
        customLogger.warn(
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
      entry: this.entryRelativePath(this.paths.core.rcontrol),
    });

    const plugin = this.config.viteOptions.plugins.push(
      createMpaPlugin({
        htmlMinify: false,
        template: this.paths.core.index as any,
        rewrites: routes,
        pages: pages,
      }) as any,
    );
  }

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
    project.sketches = ifExists(
      path.join(project.src, this.config.sketchesDir),
    );
    // Node modules
    project.modules = this.inline
      ? null
      : ifExists(path.resolve(project.root, 'node_modules'));
    project.assets = ifExists(
      path.resolve(project.root, this.config?.assetsDir ?? PATHS.IGRA_ASSETS),
    );
  }

  private loadCorePaths() {
    const { core, project } = this.paths;

    const scriptRoot = path.resolve(__dirname.split(/(src|dist)/)[0]);
    core.root = this.isIgraDev
      ? scriptRoot
      : findInDir(project.modules, PACKAGE.name)[0];

    if (core.root) {
      core.cli = this.inline ? null : scriptRoot;
      core.modules = ifExists(path.resolve(core.root, 'node_modules'));
      core.script =
        ifExists(path.resolve(core.root, 'src')) ??
        ifExists(path.resolve(core.root, 'dist/core/src'));
      core.runtime = core.script && `${core.script}/runtime`;
      core.rcontrol =
        core.runtime && findInDir(core.runtime, PATTERNS.RCONTROL)[0];
      core.index = ifExists(path.resolve(core.root, 'index.html'));
      core.assets = ifExists(path.resolve(core.root, 'assets'));
    }
  }

  private loadDevPaths() {
    const dev = (this.paths.dev = {} as any);

    dev.root = path.dirname(this.paths.core.root);
    dev.dist = path.join(
      dev.root,
      path.basename(this.paths.project.root),
      'dist',
    );
  }

  private loadSketches() {
    this.sketches = this.scanForSketches(this.paths.project.sketches);

    if (Object.entries(this.sketches).length === 0)
      throw new Error(ERRORS.SKETCHES_NOT_FOUND(this.config.sketchesDir));
  }

  private scanForSketches(dir: string, recursive = true) {
    const entries: { [route: string]: string } = {};
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
      if (item.isDirectory()) {
        const fullPath = path.join(dir, item.name);
        const relativePath = path.relative(
          this.paths.project.sketches,
          fullPath,
        );

        if (recursive) Object.assign(entries, this.scanForSketches(fullPath));

        const entry = findInDir(
          fullPath,
          PATTERNS.ENTRY.replace('[name]', item.name),
        );

        if (!entry[0]) continue;

        entries[relativePath] = entry[0];
      }
    }

    return entries;
  }
}

export async function createExecutionContext();
export async function createExecutionContext(
  cliCommand: string,
  cliInput: CLIInput,
);
export async function createExecutionContext(config: IgraInlineConfig);
export async function createExecutionContext(...args: any[]) {
  const context = new ExecutionContext();

  context.init.call(context, ...args);

  return context;
}
>>>>>>> 91e9aa22310e9e3452564478949dfc1ffb4cc9ba
