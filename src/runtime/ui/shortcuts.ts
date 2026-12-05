import type { ActionId } from './actions.js';

export const exportActions: Record<string, ActionId> = {
  p: 'image-png',
  j: 'image-jpeg',
  w: 'image-webp',
  s: 'image-svg',
  v: 'record',
};

export const ctrlActions: Record<string, ActionId> = {
  s: 'save-settings',
  o: 'load-settings',
  p: 'save-preset',
  r: 'restart',
  ',': 'settings',
  f: 'fullscreen',
  z: 'undo',
};

export const ctrlShiftActions: Record<string, ActionId> = {
  i: 'import-presets',
  e: 'export-presets',
  p: 'plugins',
  r: 'resources',
  o: 'restore',
  c: 'copy-settings',
  d: 'diagnostics',
  z: 'redo',
};

export function shortcutFor(action: ActionId): string | undefined {
  if (action === 'pause') return 'Space';
  const direct = Object.entries(ctrlActions).find(([, id]) => id === action);
  if (direct) return `Ctrl+${direct[0].toUpperCase()}`;
  const shifted = Object.entries(ctrlShiftActions).find(([, id]) => id === action);
  if (shifted) return `Ctrl+Shift+${shifted[0].toUpperCase()}`;
  const exportKey = Object.entries(exportActions).find(([, id]) => id === action);
  return exportKey ? `Ctrl+E, ${exportKey[0].toUpperCase()}` : undefined;
}
