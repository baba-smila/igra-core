import { InlineConfig } from '#config/Config.js';
import { createExecutionContext, ExecutionContext } from './ExecutionContext.js';
import { CLIInput } from '../cli/types.js';

export type ExecuteAction = {
  (command?: string, input?: CLIInput): Promise<void>;
  (config?: InlineConfig): Promise<void>;
  (context: ExecutionContext): Promise<void>;
};

type ContextAction = (context: ExecutionContext) => Promise<void>;

const executeContextAction = async (action: ContextAction, ...args: any[]): Promise<void> => {
  const context = await createActionContext(...args);

  await action(context);
};

const createActionContext = async (...args: any[]): Promise<ExecutionContext> => {
  return await (createExecutionContext as Function).call(null, ...args);
};

export const runDevServer: ExecuteAction = (...args: any[]) =>
  executeContextAction((context) => context.runDevServer(), ...args);

export const runServer: ExecuteAction = (...args: any[]) =>
  executeContextAction((context) => context.runServer(), ...args);

export const build: ExecuteAction = (...args: any[]) =>
  executeContextAction((context) => context.build(true), ...args);

export const rebuild: ExecuteAction = (...args: any[]) =>
  executeContextAction((context) => context.build(true, true), ...args);

export const embed: ExecuteAction = (...args: any[]) =>
  executeContextAction((context) => context.build(true), ...args);

export const cliCommandsMap: Record<string, ExecuteAction> = {
  dev: runDevServer,
  run: runServer,
  raw: runServer,
  build,
  rebuild,
  embed,
};
