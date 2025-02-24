import {
  createExecutionContext,
  ExecutionContext,
} from './ExecutionContext.js';
import { IgraInlineConfig } from '../config/IgraConfig.js';
import { PreviewServer, ViteDevServer } from 'vite';
import { ParserOutput as CLIInput } from '@oclif/core/interfaces';
import * as vite from 'vite';
import { CLICommand } from './commands.js';

// IgraAction is any function that could be run in the context of an Igra project
interface IgraAction<TResult> {
  (cliCommand?: CLICommand, cliInput?: CLIInput): Promise<TResult>;
  (config?: IgraInlineConfig): Promise<TResult>;
  (context: ExecutionContext): Promise<TResult>;
}

// Cover ups - sorry Vite, Igra is taking over
export type IgraServer = PreviewServer & {};
export type IgraDevServer = ViteDevServer & {};

// Igra uses Vite's `createServer` method to create a development server
export const createDevServer: IgraAction<IgraDevServer> = async (
  ...args: any[]
) => {
  let context: ExecutionContext = await getExecutionContext.call(null, ...args);

  return vite.createServer(context.config.viteOptions);
};

// Igra uses Vite's `createServer` method to create a development server - this function also runs it
export const runDevServer: IgraAction<IgraDevServer> = async (
  ...args: any[]
) => {
  const server = await createDevServer.call(null, ...args);

  await server.listen();

  server.printUrls();

  return server;
};

// Igra uses Vite's `preview` server as the production server - it's the same thing
export const runServer: IgraAction<IgraServer> = async (...args: any[]) => {
  let context: ExecutionContext = await getExecutionContext.call(null, ...args);

  return await vite.preview(context.config.viteOptions);
};

async function getExecutionContext();
async function getExecutionContext(cliCommand: string, cliInput?: CLIInput);
async function getExecutionContext(config: IgraInlineConfig);
async function getExecutionContext(...args: any[]) {
  if (args[0] instanceof ExecutionContext) return args[0];
  else return await createExecutionContext.call(null, ...args);
}
