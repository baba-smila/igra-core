import { ParserOutput as CLIInput } from '@oclif/core/interfaces';
import { runDevServer, runServer } from './actions.js';

// Direct simplistic mapping of CLI commands to Igra actions
export type CLICommand = 'dev' | 'run';
export const CLICommands: Record<
  CLICommand,
  (cliInput?: CLIInput) => Promise<any>
> = {
  dev: (cliInput?: CLIInput) => runDevServer('dev', cliInput),
  run: (cliInput?: CLIInput) => runServer('run', cliInput),
};
