import path from 'path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as fs from 'fs';
import {
  dirIndexObject,
  findClosest,
  findInDir,
  ifExists,
  metaDirFile,
  noExt,
} from '@igrajs/core/file.js';
import { InlineConfig, serverOutgoingHeaders } from '@igrajs/core/config/Config.js';
import { importDefless, importTS } from './module.js';
import { logger } from './logger.js';
import { PACKAGE } from '@igrajs/core/const.js';
import { defaults } from '@igrajs/core/defaults.js';
import { CLIInput } from '../cli/types.js';
import { merge } from '@igrajs/core/merge.js';
import json5 from 'json5';
import { mapObject } from '@igrajs/core/object.js';
import { isIgraDev } from '@igrajs/core/execute/dev.js';
import { LogLevel } from 'vite';
import * as vite from 'vite';
import { configureVite } from './vite.js';
import { createBuildFingerprint, getBuildFingerprintPath } from './buildFingerprint.js';
import fsWatch, { FSWatcher } from 'chokidar';
import events from 'events';
import { forever } from '../misc.js';
import { STRINGS } from './strings.js';
import { sep } from 'path';
import { sep as posixSep } from 'path/posix';
import _ from 'lodash';
import chalk from 'chalk';
import open from 'open';

events.defaultMaxListeners = 0;

const PATTERNS = {
  CONFIG: 'igra.config.{ts,js,json}',
  RCONTROL: 'rcontrol.{ts,js}',
  ENTRY: '{index,main,[name]}.{ts,js}',
  SKETCH: 'sketch.{ts,js}',
};

const PATHS = {
  IGRA_ASSETS: 'assets',
};

const { __dirname } = metaDirFile(import.meta.url);

type Paths = {
  current: string;
  core: {
    root: string;
    src: string;
    runtime: string;
    sketch: string;
    modules: string;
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
    outDir: string;
    sketches: string;
  };
};

// const restartOnConsoleMessages = ['Pre-transform'];

export class ExecutionContext {
  //#region Fields
  cli: {
    command: string;
    input: CLIInput;
  };
  config: InlineConfig;
  baseConfig: InlineConfig;
  viteConfig: InlineConfig;
  paths: Paths;
  mainSketch: [string, string];
  sketches: { [path: string]: string };
  inline: boolean;
  isIgraDev: boolean;
  debug: boolean;
  //#endregion

  //#region Initialization
  // Basically settings the args
  init(): Promise<void>;
  init(config: InlineConfig): Promise<void>;
  init(cliCommand: string, cliInput: CLIInput): Promise<void>;
  async init(...args: any[]): Promise<void> {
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

    await this.internalInit();
  }
  //#endregion

  // TODO: Overview and improve ExecutionContext
  //#region Main context load
  private async internalInit() {
    logger.log('');
    // Basic paths
    const projectRoot =
      (this.cli?.input?.flags?.project && path.resolve(this.cli.input.flags.project)) ||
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

    if (this.isIgraDev && this._firstLoad) {
      logger.log(chalk.underline('IGRA DEV ENV'));
      logger.log(' ');
    }

    this.debug = this.cli?.input?.flags?.debug;
  }

  private async load() {
    // ------------------
    // ORDER IS IMPORTANT
    // ------------------

    // Load igra config
    await this.loadConfig();

    // Load paths
    this.loadPaths();

    // Developer config - for igra's dev environment
    this.setDevConfig();

    // Igra overrides
    this.setConfigOverrides();

    // Explicit CLI flags take precedence over config defaults.
    this.setFlagConfig();

    // Load sketch entries
    this.loadSketches();

    // Validate context - throw errors if something is missing
    this.validate();

    this.mainSketch = configureVite({
      config: this.config,
      core: {
        root: this.paths.core.root,
        modules: this.paths.core.modules,
        assets: this.paths.core.assets,
        index: this.paths.core.index,
      },
      project: {
        root: this.paths.project.root,
        assets: this.paths.project.assets,
      },
      sketches: this.sketches,
      mainSketchId: this.cli?.input?.args?.[0] ?? this.config.mainSketch,
      onConfigResolved: (config) => {
        this.viteConfig = config;
      },
      addServerOutgoingHeaders: (middlewares) => this.addServerOutgoingHeaders(middlewares),
    });

    // Echo debug information if debug flag is set
    if (this.debug) {
      if (this.cli) {
        process.stdout.write('CLI Input: ');
        console.dir(this.cli.input);
      }

      console.log('Execution context: ');
      console.dir(this, { depth: null });
    }

    await this.setEnvVars();

    return this;
  }

  private addServerOutgoingHeaders(middlewares: vite.Connect.Server) {
    middlewares.use((_req, res, next) => {
      res.removeHeader('Content-Security-Policy-Report-Only');

      for (const [key, value] of Object.entries(serverOutgoingHeaders)) {
        res.setHeader(key, value);
      }

      next();
    });
  }

  //#endregion

  //#region Environment variables
  async setEnvVars() {
    const { define } = this.config.viteOptions;

    define.CONFIG = this.baseConfig;

    define.DEFAULTS = this.config.defaults ?? {};

    if (this.paths.project.assets) {
      define.ASSETS = await dirIndexObject(this.paths.project.assets, this.paths.project.root, {
        rootSlash: true,
      });

      // Replace all slashes to foreward slashes for cross-platform compatibility
      // define.ASSETS = JSON.parse(JSON.stringify(define.ASSETS).replaceAll('\\', '/'));
    } else {
      define.ASSETS = {};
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
    for (;;) {
      let instance: T;
      try {
        if (!this._firstLoad) logger.info(STRINGS.RELOADING);
        await this.load(); // Reload context
        instance = await action(); // Run action
        this._firstLoad = false;
        if (watch) await this.watchForChanges();
        else await forever(); // Wait forever (or until ctrl+c or whatever)
        dispose(instance); // Dispose action instance
      } catch (error: any) {
        if (instance !== undefined) {
          try {
            dispose(instance);
          } catch (disposeError) {
            logger.fullError(disposeError);
          }
        }
        logger.fullError(error);
        logger.info(STRINGS.WAITING_FOR_CHANGES);
        await this.watchForChanges();
      }
    }
  }

  async runDevServer() {
    await this.execute(
      async () => {
        const server = await vite.createServer(this.config.viteOptions);

        await server.listen();
        this.printUrls(server);
        logger.log(' ');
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
    await this.execute(
      async () => {
        await this.build();
        const server = await vite.preview(this.config.viteOptions);

        this.printUrls(server);
        logger.log(' ');
        this.printSketches();

        this.addServerOutgoingHeaders(server.middlewares);

        return server;
      },
      false,
      (server) => server.close(),
    );
  }

  async buildStandalone() {
    await this.build();
    this.printSketches();

    // Open browser on the main sketch index
    const indexPath = path.join(this.paths.project.outDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      await open(indexPath);
    }
  }

  async build(exit = false, force = false) {
    await this.load();

    const outDir = this.paths.project.outDir;
    const outputIndex = path.join(outDir, 'index.html');
    const fingerprintPath = getBuildFingerprintPath(outDir);
    const fingerprint = createBuildFingerprint(
      this.getBuildInputs(),
      [outDir, this.paths.project.modules],
      [
        this.mainSketch[0],
        this.config.viteOptions.base,
        this.config.viteOptions.mode,
        this.config.assetsDir,
        this.config.viteOptions.build?.outDir,
        this.config.viteOptions.build?.target,
        this.config.viteOptions.build?.minify,
        this.config.viteOptions.build?.sourcemap,
        this.config.viteOptions.build?.cssCodeSplit,
      ],
    );
    const existingFingerprint = fs.existsSync(fingerprintPath)
      ? fs.readFileSync(fingerprintPath, 'utf8')
      : undefined;

    if (!force && existingFingerprint === fingerprint && fs.existsSync(outputIndex)) {
      if (exit) {
        logger.info(`${chalk.green('Build is up to date.')}`);
        logger.info(`${chalk.green('Use rebuild to force a rebuild.')}`);
        logger.log('');
        process.exit(0);
      }
      return;
    }

    try {
      fs.rmSync(fingerprintPath, { force: true });
      await vite.build(this.config.viteOptions);

      // Copy main sketch index to outDir root (mpa plugin does not create index.html for some reason)
      fs.copyFileSync(
        path.join(outDir, this.mainSketch[0], 'index.html'),
        outputIndex,
      );
      fs.writeFileSync(fingerprintPath, fingerprint);

      logger.info('');
      logger.info(`${chalk.bold(`Output location: ${outDir}`)}`);
      logger.info('');
      if (exit) process.exit(0);
    } catch (error) {
      if (exit) process.exit(1);
      else throw error;
    }
  }

  private getBuildInputs() {
    const { project, core } = this.paths;
    const inputs = [
      project.src,
      project.assets,
      project.config,
      core.src,
      core.assets,
      path.join(core.root, 'package.json'),
    ].filter((item): item is string => !!item);

    const metadataFiles = [
      'package.json',
      'pnpm-lock.yaml',
      'pnpm-workspace.yaml',
      'package-lock.json',
      'yarn.lock',
      'bun.lock',
      'bun.lockb',
      'tsconfig.json',
    ];
    let directory = project.root;
    for (let depth = 0; depth < 8; depth++) {
      for (const file of metadataFiles) {
        const filePath = path.join(directory, file);
        if (fs.existsSync(filePath)) inputs.push(filePath);
      }

      if (fs.existsSync(path.join(directory, '.git'))) break;
      const parent = path.dirname(directory);
      if (parent === directory) break;
      directory = parent;
    }

    return inputs;
  }
  //#endregion

  //#region Watch (FS & console messages)
  private _watch = true;
  private _watcher: FSWatcher;
  private _reloadPending = false;
  private _watchStamp = Date.now();
  private _lastWatchChange: 'sketches' | 'config' | 'assets' = null;

  private createWatchers() {
    if (this._watcher) this._watcher.close();

    const { sketches, assets, config } = this.paths.project;
    this._watcher = fsWatch
      .watch(
        [sketches, assets, config].filter((a) => !!a),
        {
          ignoreInitial: true,

          awaitWriteFinish: {
            stabilityThreshold: 500,
            pollInterval: 50,
          },
        },
      )
      .on('all', (event, path) => {
        if (!this._watch) return;

        // Watch sketches folder changes
        // File structure only - code changes are monitored by vite
        if (
          sketches &&
          path.startsWith(sketches) &&
          event.in('add', 'addDir', 'unlink', 'unlinkDir')
        )
          this.onWatchChange('sketches');

        // Watch config changes
        // If user creates a config - he will need to restart
        if (config && path == config && event == 'change') this.onWatchChange('config');

        // Watch assets changes
        // All types of changes
        if (assets && path.startsWith(assets)) this.onWatchChange('assets');
      });

    // onConsoleMessage.on('message', (msg) => {
    //   if (restartOnConsoleMessages.some((m) => msg.includes(m))) {
    //     // this._reloadPending = true;
    //   }
    // });
  }

  private onWatchChange(whatChanged: 'sketches' | 'config' | 'assets') {
    this._watch = false;
    this._lastWatchChange = whatChanged;
    this._watchStamp = Date.now();
  }

  private watchForChanges() {
    this._watch = true;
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
      (this.cli?.input?.flags.config && // From CLI --config flag
        ifExists(this.cli.input.flags.config)) ||
      (this.config?.viteOptions?.configFile && // From inline config
        ifExists(this.config.viteOptions.configFile)) ||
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

  //#region TypeScript related
  private async resolveTSPaths() {
    return;
    this.config.viteOptions.resolve.alias = {
      '@': this.paths.project.src,
    };

    if (!this.config.resolveTSPaths) return;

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
    } catch (error) {
      logger.fullError(error);
    }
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
  private loadSketches() {
    this.sketches = this.scanForSketches(this.paths.project.sketches);

    if (Object.entries(this.sketches).length === 0)
      throw new Error(STRINGS.SKETCHES_NOT_FOUND(this.config.sketchesDir));
  }

  private scanForSketches(dir: string, nested = false) {
    const entries: { [route: string]: string } = {};
    const items = fs.readdirSync(dir, { withFileTypes: true });

    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      const relativePath = path.relative(this.paths.project.sketches, fullPath);
      if (item.isDirectory()) {
        Object.assign(entries, this.scanForSketches(fullPath, true));

        const entry = findInDir(fullPath, PATTERNS.ENTRY.replace('[name]', item.name));

        if (!entry?.length) continue;

        entries[this.replacePosixSep(relativePath)] = entry[0];
      } else if (!nested && !item.name.startsWith('index.')) {
        entries[this.replacePosixSep(noExt(relativePath))] = fullPath;
      }
    }

    return entries;
  }

  replacePosixSep(value: string) {
    return value.replaceAll(sep, posixSep);
  }

  private _printedUrls = false;
  private printUrls(server: vite.ViteDevServer | vite.PreviewServer) {
    if (!this._printedUrls) {
      server.printUrls();
      this._printedUrls = true;
    }
  }

  private printSketches() {
    if (this._lastWatchChange && !this._lastWatchChange.in('sketches', 'config')) return;

    logger.info(`${chalk.bold(`${STRINGS.MAIN_SKETCH}:`)} ${this.mainSketch[0]}`);
    logger.info(`${chalk.bold(`${STRINGS.SKETCHES}:`)} ${Object.keys(this.sketches).join(', ')}`);
  }
  //#endregion

  //#region Paths
  private loadPaths() {
    // User related
    this.loadProjectPaths();
    // System related
    this.loadCorePaths();

    if (this.isIgraDev) this.loadDevPaths();

    this.createWatchers();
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
    if (!project.src)
      throw new Error(
        `Cannot find project source directory at ${path.resolve(project.root, 'src')}`,
      );
    project.outDir =
      this.config && path.resolve(project.root, this.config.viteOptions.build?.outDir ?? 'dist');

    project.sketches = this.config && ifExists(path.join(project.src, this.config.sketchesDir));
    if (!project.sketches)
      throw new Error(
        `Cannot find project sketches directory at ${path.join(project.src, this.config.sketchesDir)}`,
      );
    // Node modules
    project.modules = this.inline ? null : ifExists(path.resolve(project.root, 'node_modules'));
    if (!project.modules)
      throw new Error(
        `Cannot find project node_modules directory at ${path.resolve(project.root, 'node_modules')}, reinstall dependencies.`,
      );
    project.assets = ifExists(
      path.resolve(project.root, this.config?.assetsDir ?? PATHS.IGRA_ASSETS),
    );
  }

  private loadCorePaths() {
    const { core } = this.paths;
    const packagePath = findClosest(path.dirname(fileURLToPath(import.meta.url)), 'package.json', 10)?.[0];
    if (!packagePath)
      throw new Error(`Cannot find the ${PACKAGE.name} package, reinstall ${PACKAGE.name}.`);
    core.root = path.dirname(packagePath);
    const resolveFromCore = createRequire(import.meta.url);
    const vuePackagePath = resolveFromCore.resolve('vue/package.json');
    core.modules = path.dirname(path.dirname(vuePackagePath));

    core.src =
      ifExists(path.resolve(core.root, 'src')) ??
      ifExists(path.resolve(core.root, 'dist/core/src'));

    if (!core.src)
      throw new Error(`Cannot find ${PACKAGE.name} source directory, reinstall ${PACKAGE.name}.`);

    core.runtime = core.src && `${core.src}/runtime`;
    if (!core.runtime)
      throw new Error(`Cannot find ${PACKAGE.name} runtime directory, reinstall ${PACKAGE.name}.`);

    core.sketch = core.runtime && findInDir(core.runtime, PATTERNS.SKETCH)[0];

    core.index = ifExists(path.resolve(core.src, 'index.html'));
    if (!core.index)
      throw new Error(`Cannot find ${PACKAGE.name} index.html, reinstall ${PACKAGE.name}.`);

    // core.rcontrol = core.runtime && findInDir(core.runtime, PATTERNS.RCONTROL)[0];

    core.assets = ifExists(path.resolve(core.root, 'assets'));
    if (!core.assets)
      throw new Error(`Cannot find ${PACKAGE.name} assets directory, reinstall ${PACKAGE.name}.`);
  }

  private loadDevPaths() {
    const dev = (this.paths.dev = {} as any);

    dev.root = path.dirname(this.paths.core.root);
    dev.dist = path.join(dev.root, path.basename(this.paths.project.root), 'dist');
  }
  //#endregion
}

export async function createExecutionContext(): Promise<ExecutionContext>;
export async function createExecutionContext(context: ExecutionContext): Promise<ExecutionContext>;
export async function createExecutionContext(cliCommand: string, cliInput: CLIInput): Promise<ExecutionContext>;
export async function createExecutionContext(config: InlineConfig): Promise<ExecutionContext>;
export async function createExecutionContext(
  ...args: [] | [ExecutionContext] | [string, CLIInput] | [InlineConfig]
) {
  if (args[0] instanceof ExecutionContext) return args[0];

  const context = new ExecutionContext();

  if (typeof args[0] === 'string') await context.init(args[0], args[1]);
  else if (args[0]) await context.init(args[0]);
  else await context.init();

  return context;
}
