import { InlineConfig } from '../../../config/index.js';
import { CAC } from 'cac';
import { createCLIInput } from '../common.js';
import { isIgraDev } from '../../dev.js';
import { findClosest } from '@igrajs/core/file.js';
import { STRINGS } from '../../strings.js';
import chalk from 'chalk';
import path from 'path';
import { CLIInput } from '../types.js';
import { runDevServer, runServer } from '../../actions.js';

const runCommands = {
  dev: (cliInput?: CLIInput) => runDevServer('dev', cliInput),
  run: (cliInput?: CLIInput) => runServer('run', cliInput),
  raw: (cliInput?: CLIInput) => runServer('raw', cliInput),
};

/**
 * Create a run command for the CLI. (dev, run, raw)
 *
 * @param cli
 * @param command
 * @param desc
 */
export function createRunCommand(cli: CAC, command: string, desc: string) {
  cli
    .command(`${command} [sketch]`, desc)
    .usage(
      `${command} [sketch] [options]

        Specify a sketch to serve as the main sketch in the index of the server.
        If not provided, first loaded sketch will be used.`,
    )
    .example(
      `igra ${command} mySketch [options]
        Specify a sketch to serve as the main sketch in the index of the server`,
    )
    .example(
      `igra ${command} [options]
        First sketch loaded will be used as the main sketch in the index of the server
        `,
    )
    .option('-p, --project <path>', 'Path to project folder (default: current folder)', {
      default: '.',
      type: [String],
    })
    .option('-c, --config <path>', 'Path to config file (default: igra.config.{ts,js,json})', {
      default: 'igra.config.js',
      type: [String],
    })
    .option('-l, --logLevel <level>', 'Log level (default: all)', {
      default: 'all',
      type: [String],
    })
    .option('--root <path>', 'Root directory (default: current folder)', {
      default: '.',
      type: [String],
    })
    .option('--port <port>', `Port to run on (default: ${InlineConfig.port})`, {
      default: InlineConfig.port,
      type: [Number],
    })
    .option(
      '--backendPort <port>',
      `Port for the backend server (default: ${InlineConfig.backend.port})`,
      { default: InlineConfig.backend.port, type: [Number] },
    )
    .option('--strictPort', 'Exit if port is already in use (default: false)', {
      default: false,
      type: [Boolean],
    })
    .option('--strictBackendPort', 'Exit if backend port is already in use (default: false)', {
      default: false,
      type: [Boolean],
    })
    .option('--host <host>', 'Host to run on (default: localhost)', {
      default: 'localhost',
      type: [String],
    })
    .option('--open', 'Open browser on startup (default: true)', {
      default: false,
      type: [Boolean],
    })
    .option('--base <path>', 'Public base path (default: /)', {
      default: '/',
      type: [String],
    })
    .option('--throw', 'Throw full errors', { type: [Boolean] })
    .option('--debug', 'Debug mode', { type: [Boolean] })
    //.option('--noDev', "Ignore dev mode even if it's igra's development environment")
    .action(async (...args: any[]) => {
      const input = createCLIInput(...args);

      let projectRoot =
        (input.flags?.project && path.resolve(input.flags?.project)) || process.cwd();
      const projectPackageJson = findClosest(projectRoot, 'package.json');
      projectRoot = projectPackageJson && path.dirname(projectPackageJson[0]);
      if (!projectRoot) throw new Error(STRINGS.NOT_A_PROJECT);

      const isDev = await isIgraDev(projectRoot);

      if (isDev) console.log(chalk.underline('\nIGRA DEVELOPMENT ENVIRONMENT\n'));

      await runCommands[command](input);
    });
}
