import { Intent } from '@blueprintjs/core';
import { CommandId, DialogId } from './shellTypes.js';

export interface CommandRuntime {
  openDialog: (dialog: DialogId) => void;
  notify: (message: string, intent?: Intent) => void;
}

type CommandHandler = (runtime: CommandRuntime) => void;

const REGISTRY: Record<CommandId, CommandHandler> = {
  newConfiguration: (runtime) => runtime.notify('New configuration', Intent.PRIMARY),
  openConfiguration: (runtime) => runtime.openDialog('openConfiguration'),
  openRecent: (runtime) => runtime.notify('Open recent', Intent.NONE),
  saveConfiguration: (runtime) => runtime.notify('Configuration saved', Intent.SUCCESS),
  saveConfigurationAs: (runtime) => runtime.openDialog('saveConfigurationAs'),
  exportPng: (runtime) => runtime.notify('PNG exported', Intent.SUCCESS),
  exportSvg: (runtime) => runtime.notify('SVG exported', Intent.SUCCESS),
  closeConfiguration: (runtime) => runtime.notify('Configuration closed', Intent.NONE),
  savePreset: (runtime) => runtime.notify('Preset saved', Intent.SUCCESS),
  savePresetAs: (runtime) => runtime.openDialog('savePresetAs'),
  loadPreset: (runtime) => runtime.notify('Preset loaded', Intent.SUCCESS),
  renamePreset: (runtime) => runtime.openDialog('renamePreset'),
  duplicatePreset: (runtime) => runtime.notify('Preset duplicated', Intent.NONE),
  deletePreset: (runtime) => runtime.notify('Preset deleted', Intent.WARNING),
  keyboardShortcuts: (runtime) => runtime.openDialog('keyboardShortcuts'),
  documentation: () => {
    window.open('https://github.com/baba-smila/igrajs', '_blank', 'noopener,noreferrer');
  },
  about: (runtime) => runtime.openDialog('about'),
};

export function runCommand(command: CommandId, runtime: CommandRuntime) {
  REGISTRY[command]?.(runtime);
}
