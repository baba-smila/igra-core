import { createExecutionContext, ExecutionContext } from './ExecutionContext.js';
// import { IgraInlineConfig } from '../config/IgraConfig.js';
import { PreviewServer, ViteDevServer } from 'vite';
import { CLICommand, CLIInput } from './cli/types.js';
import { InlineConfig } from '@igrajs/core/config/Config.js';

// IgraAction is any function that could be run in the context of an Igra project
interface IgraAction {
  (command?: CLICommand, input?: CLIInput): Promise<void>;
  (config?: InlineConfig): Promise<void>;
  (context: ExecutionContext): Promise<void>;
}

// Cover ups
export type IgraServer = PreviewServer & {};
export type IgraDevServer = ViteDevServer & {};
// Igra uses Vite's `createServer` method to create a development server - this function also runs it
export const runDevServer: IgraAction = async (...args: any[]) => {
  let context: ExecutionContext = await (createExecutionContext as Function).call(null, ...args);

  await context.runDevServer();
};

// Igra uses Vite's `preview` server as the production server - it's the same thing
export const runServer: IgraAction = async (...args: any[]) => {
  let context: ExecutionContext = await (createExecutionContext as Function).call(null, ...args);

  await context.runServer();
};
