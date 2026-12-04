// Simple mapping of CLI commands to Igra actions.
// dev - runs the development server
// run - runs the production server
// static - builds and opens the project as a local file in the browser
// build - builds the project
// rebuild - forces a rebuild of the project

export type CLIInput = {
  flags?: {
    project?: string;
    language?: string;
    template?: string;
    ide?: string;
    install?: boolean;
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
