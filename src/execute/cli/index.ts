import { cac } from 'cac';
import chalk from 'chalk';
// import updateNotifier from 'update-notifier';
import pkg from '../../../../package.json' with { type: 'json' };
import icon from 'log-symbols';
import { banner } from '@igrajs/core/internal/banner.js';
import { createRunCommand } from './commands/run.js';

// Initialize CLI instance
const cli = cac();

// updateNotifier({ pkg }).notify();

// Default command: show banner and help
cli.command('').action(async () => {
  await banner();
  cli.outputHelp();
});

// Create dev command
createRunCommand(cli, 'dev', 'Run the development server for the current project.');

// Create run command
createRunCommand(cli, 'run', 'Run the production server for the current project.');

// Create raw command
createRunCommand(
  cli,
  'raw',
  'Run the raw production server for the current project (no UI, for presentations).',
);

// Show help and version info
cli.help();
cli.version(pkg.version);

// Parse and execute CLI arguments
try {
  cli.parse();
} catch (error) {
  if (error instanceof Error) {
    console.error(chalk.red(`${icon.error} Error: ${error.message}`));
  } else {
    console.error(chalk.red(`${icon.error} An unknown error occurred.`));
  }
  process.exit(1);
}
