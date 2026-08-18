import { useEffect } from 'react';
import { useCommands } from './CommandProvider.js';

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;

  return target.isContentEditable;
}

export function GlobalShortcuts() {
  const { execute } = useCommands();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;
      if (!event.ctrlKey) return;

      const key = event.key.toLowerCase();

      if (key === 's' && event.shiftKey) {
        event.preventDefault();
        execute('saveConfigurationAs');
        return;
      }

      if (key === 's') {
        event.preventDefault();
        execute('saveConfiguration');
        return;
      }

      if (key === 'o') {
        event.preventDefault();
        execute('openConfiguration');
        return;
      }

      if (key === 'e') {
        event.preventDefault();
        execute('exportSvg');
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [execute]);

  return null;
}
