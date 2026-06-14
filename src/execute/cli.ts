import { runDevServer, runServer } from './actions.js';

// Simple mapping of CLI commands to Igra actions.
// dev - runs the development server
// run - runs the production server
// raw - runs the production server without any UI and control (for displays, screens, etc.)
export type CLICommand = 'dev' | 'run' | 'raw';
export type CLIInput = {
  flags?: {
    project?: string;
    config?: string;
    logLevel?: string;
    mode?: string;
    root?: string;
    base?: string;
    port?: number;
    host?: string;
    open?: boolean;
    strictPort?: boolean;
    strictBackendPort?: boolean;
    backendPort?: number;
    noDev?: boolean;
    debug?: boolean;
    throw?: boolean;
  };
  args?: any[];
};

const CLICommands = {
  dev: (cliInput?: CLIInput) => runDevServer('dev', cliInput),
  run: (cliInput?: CLIInput) => runServer('run', cliInput),
  raw: (cliInput?: CLIInput) => runServer('raw', cliInput),
};

export default CLICommands;
