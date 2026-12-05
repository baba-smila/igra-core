import { cac } from 'cac';
import chalk from 'chalk';
import { PACKAGE } from '#const';
import icon from 'log-symbols';
import { banner } from '@igrajs/core/internal/banner.js';
import { createRunCommand } from './commands/run.js';
import { createCreateCommand } from './commands/create.js';
import { createProjectCommand } from './commands/project.js';
import updateNotifier from 'update-notifier';

// Initialize CLI instance
const cli = cac('igra');

try {
  updateNotifier({ pkg: PACKAGE }).notify();
} catch {}

// Default command: show banner and help
cli.command('').action(async () => {
  await banner();
  cli.outputHelp();
});

// Create dev command
createRunCommand(cli, 'dev', 'Run the development server for the current project.');
createRunCommand(cli, 'run', 'Run the production server for the current project.');
createCreateCommand(cli);
createProjectCommand(cli, 'static', 'Build and open the project from the local file system.');
createProjectCommand(cli, 'build', 'Build the current project.');
createProjectCommand(cli, 'rebuild', 'Force a rebuild of the current project.');
// Implement
createProjectCommand(
  cli,
  'embed',
  'Create an embeddable version of a specific sketch in this project.',
);

// Show help and version info
cli.help();
cli.version(PACKAGE.version);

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
