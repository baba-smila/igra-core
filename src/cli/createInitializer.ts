import { cac } from 'cac';
import { PACKAGE } from '#const';
import { createCreateCommand } from './commands/create.js';

const cli = cac('create-igra');
createCreateCommand(cli, { initializer: true });
cli.help();
cli.version(PACKAGE.version);

try {
  cli.parse();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
