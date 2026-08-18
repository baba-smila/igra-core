import type { Intent } from '@blueprintjs/core';
import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo } from 'react';
import type { DialogId, CommandId } from './shellTypes.js';
import { runCommand } from './commandRegistry.js';

interface CommandContextValue {
  execute: (command: CommandId) => void;
}

const CommandContext = createContext<CommandContextValue>({
  execute: () => {
    // no-op default for startup and tests
  },
});

interface CommandProviderProps extends PropsWithChildren {
  openDialog: (dialog: DialogId) => void;
  notify: (message: string, intent?: Intent) => void;
}

export function CommandProvider({ children, openDialog, notify }: CommandProviderProps) {
  const execute = useCallback(
    (command: CommandId) => {
      runCommand(command, { openDialog, notify });
    },
    [openDialog, notify],
  );

  const value = useMemo(() => ({ execute }), [execute]);

  return <CommandContext.Provider value={value}>{children}</CommandContext.Provider>;
}

export function useCommands() {
  return useContext(CommandContext);
}
