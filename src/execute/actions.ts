import {
  createExecutionContext,
  ExecutionContext,
} from './ExecutionContext.js';
// import { IgraInlineConfig } from '../config/IgraConfig.js';
import { PreviewServer, ViteDevServer } from 'vite';
import { ParserOutput as CLIInput } from '@oclif/core/interfaces';
import { CLICommand } from './commands.js';
import { IgraInlineConfig } from '@igrajs/core/config/IgraConfig.js';

// IgraAction is any function that could be run in the context of an Igra project
interface IgraAction {
  (cliCommand?: CLICommand, cliInput?: CLIInput): Promise<void>;
  (config?: IgraInlineConfig): Promise<void>;
  (context: ExecutionContext): Promise<void>;
}

// Cover ups - sorry Vite, Igra is taking over
export type IgraServer = PreviewServer & {};
export type IgraDevServer = ViteDevServer & {};
// Igra uses Vite's `createServer` method to create a development server - this function also runs it
export const runDevServer: IgraAction = async (...args: any[]) => {
  let context: ExecutionContext = await getExecutionContext.call(null, ...args);

  await context.runDevServer();
};

// Igra uses Vite's `preview` server as the production server - it's the same thing
export const runServer: IgraAction = async (...args: any[]) => {
  let context: ExecutionContext = await getExecutionContext.call(null, ...args);

  await context.runServer();
};

async function getExecutionContext();
async function getExecutionContext(cliCommand: string, cliInput?: CLIInput);
async function getExecutionContext(config: IgraInlineConfig);
async function getExecutionContext(...args: any[]) {
  if (args[0] instanceof ExecutionContext) return args[0];
  else return await createExecutionContext.call(null, ...args);
}
