import { createApp, defineComponent, ref } from 'vue';
import { DialogContent, DialogDescription, DialogRoot, DialogTitle } from 'reka-ui';
import './ActionDialog.scss';
import { useDialogDrag } from './useDialogDrag.js';
import { DialogSelect } from './DialogSelect.js';

export interface ActionDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  input?: { label: string; value: string; choices?: readonly string[] };
  alert?: boolean;
}

const ActionDialog = defineComponent(
  (props: { options: ActionDialogOptions; finish: (value: string | null) => void }) => {
    const value = ref(props.options.input?.value ?? '');
    const drag = useDialogDrag();
    const submit = () => props.finish(props.options.input ? value.value : 'ok');
    return () => (
      <DialogRoot
        open
        {...{
          'onUpdate:open': (open: boolean) => {
            if (!open) props.finish(null);
          },
        }}
      >
        <div class="igra-action-backdrop">
          <DialogContent class="igra-action-dialog" style={{ translate: `${drag.offset.value.x}px ${drag.offset.value.y}px` }}>
            <form
              onSubmit={(event: Event) => {
                event.preventDefault();
                submit();
              }}
            >
              <div class="igra-action-drag" onPointerdown={drag.start}><DialogTitle>{props.options.title}</DialogTitle></div>
              <DialogDescription>{props.options.message}</DialogDescription>
              {props.options.input && (
                <label>
                  <span>{props.options.input.label}</span>
                  {props.options.input.choices ? (
                    <DialogSelect
                      label={props.options.input.label}
                      value={value.value}
                      change={(next: string) => { value.value = next; }}
                      options={props.options.input.choices.map((choice) => ({ value: choice, label: choice }))}
                    />
                  ) : (
                    <input
                      type="text"
                      value={value.value}
                      onInput={(event) => {
                        value.value = (event.target as HTMLInputElement).value;
                      }}
                    />
                  )}
                </label>
              )}
              <div class="igra-action-buttons">
                {!props.options.alert && (
                  <button type="button" onClick={() => props.finish(null)}>
                    Cancel
                  </button>
                )}
                <button type="submit" class="igra-action-primary">
                  {props.options.confirmLabel ?? 'OK'}
                </button>
              </div>
            </form>
          </DialogContent>
        </div>
      </DialogRoot>
    );
  },
  { props: ['options', 'finish'] },
);

export function createActionDialogs() {
  const pending: Array<{
    options: ActionDialogOptions;
    resolve: (value: string | null) => void;
    reject: (error: unknown) => void;
  }> = [];
  let active: { resolve: (value: string | null) => void; close: () => void } | undefined;
  let disposed = false;
  function showNext() {
    if (disposed || active || !pending.length) return;
    const request = pending.shift();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const previous = document.activeElement;
    const app = createApp(ActionDialog, {
      options: request.options,
      finish: (value: string | null) => {
        if (!active) return;
        const current = active;
        active = undefined;
        current.close();
        current.resolve(value);
        showNext();
      },
    });
    active = {
      resolve: request.resolve,
      close: () => {
        app.unmount();
        host.remove();
        if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      },
    };
    try {
      app.mount(host);
    } catch (error) {
      active.close();
      active = undefined;
      request.reject(error);
      showNext();
    }
  }
  return {
    request(options: ActionDialogOptions): Promise<string | null> {
      if (disposed) return Promise.resolve(null);
      return new Promise((resolve, reject) => {
        pending.push({ options, resolve, reject });
        showNext();
      });
    },
    dispose() {
      disposed = true;
      if (active) {
        active.close();
        active.resolve(null);
        active = undefined;
      }
      pending.splice(0).forEach((request) => request.resolve(null));
    },
  };
}
