import { Button, Classes, Dialog } from '@blueprintjs/core';
import type { ReactNode } from 'react';
import type { DialogId } from './shellTypes.js';

interface DialogManagerProps {
  activeDialog: DialogId | null;
  onClose: () => void;
}

function ShellDialog({
  isOpen,
  title,
  body,
  onClose,
}: {
  isOpen: boolean;
  title: string;
  body: ReactNode;
  onClose: () => void;
}) {
  return (
    <Dialog isOpen={isOpen} title={title} onClose={onClose} className="igra-shell-dialog bp5-dark" canOutsideClickClose>
      <div className={Classes.DIALOG_BODY}>{body}</div>
      <div className={Classes.DIALOG_FOOTER}>
        <div className={Classes.DIALOG_FOOTER_ACTIONS}>
          <Button minimal onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

export function DialogManager({ activeDialog, onClose }: DialogManagerProps) {
  return (
    <>
      <ShellDialog
        isOpen={activeDialog === 'openConfiguration'}
        title="Open Configuration"
        body="Configuration picker UI will be added here."
        onClose={onClose}
      />
      <ShellDialog
        isOpen={activeDialog === 'saveConfigurationAs'}
        title="Save Configuration As"
        body="Save-as form UI will be added here."
        onClose={onClose}
      />
      <ShellDialog
        isOpen={activeDialog === 'savePresetAs'}
        title="Save Preset As"
        body="Preset naming UI will be added here."
        onClose={onClose}
      />
      <ShellDialog
        isOpen={activeDialog === 'renamePreset'}
        title="Rename Preset"
        body="Preset rename UI will be added here."
        onClose={onClose}
      />
      <ShellDialog
        isOpen={activeDialog === 'about'}
        title="About IGRA"
        body="IGRA is a creative coding framework and studio for interactive, algorithmic artwork."
        onClose={onClose}
      />
      <ShellDialog
        isOpen={activeDialog === 'keyboardShortcuts'}
        title="Keyboard Shortcuts"
        body={
          <ul className="igra-shell-shortcuts-list">
            <li>Ctrl+S: Save Configuration</li>
            <li>Ctrl+Shift+S: Save Configuration As</li>
            <li>Ctrl+O: Open Configuration</li>
            <li>Ctrl+E: Export SVG</li>
          </ul>
        }
        onClose={onClose}
      />
    </>
  );
}
