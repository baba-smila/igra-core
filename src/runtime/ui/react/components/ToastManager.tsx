import { Intent, OverlayToaster, Position } from '@blueprintjs/core';
import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useEffect, useRef } from 'react';

interface ToastContextValue {
  notify: (message: string, intent?: Intent) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {
    // no-op default for startup and tests
  },
});

export function ToastManager({ children }: PropsWithChildren) {
  const toasterRef = useRef<Awaited<ReturnType<typeof OverlayToaster.create>> | null>(null);
  const pendingRef = useRef<Array<{ message: string; intent: Intent }>>([]);

  useEffect(() => {
    let disposed = false;

    OverlayToaster.create({
      className: 'igra-shell-toaster',
      position: Position.BOTTOM_RIGHT,
      maxToasts: 4,
      autoFocus: false,
      canEscapeKeyClear: true,
    }).then((toaster) => {
      if (disposed) {
        toaster.clear();
        return;
      }

      toasterRef.current = toaster;

      for (const pending of pendingRef.current) {
        toaster.show({ message: pending.message, intent: pending.intent, timeout: 1800 });
      }

      pendingRef.current = [];
    });

    return () => {
      disposed = true;
      toasterRef.current?.clear();
      toasterRef.current = null;
      pendingRef.current = [];
    };
  }, []);

  const notify = useCallback((message: string, intent: Intent = Intent.NONE) => {
    if (toasterRef.current) {
      toasterRef.current.show({ message, intent, timeout: 1800 });
      return;
    }

    pendingRef.current.push({ message, intent });
  }, []);

  return <ToastContext.Provider value={{ notify }}>{children}</ToastContext.Provider>;
}

export function useToast() {
  return useContext(ToastContext);
}
