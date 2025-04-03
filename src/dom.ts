import $ from 'jquery';
import { defaults } from './defaults.js';

export type CreateCanvasOptions = {
  willReadFrequently?: boolean;
  gl?: boolean;
};

export function promisedDomEvent<
  TElement extends HTMLElement,
  TEvent extends keyof HTMLElementEventMap,
>(element: TElement, event: TEvent) {
  return new Promise<HTMLElementEventMap[TEvent]>((resolve) => {
    element.addEventListener(event, (e) => resolve(e), { once: true });
  });
}

export function createOffscreenCanvas<
  TCanvas extends HTMLCanvasElement | OffscreenCanvas =
    | HTMLCanvasElement
    | OffscreenCanvas,
>(
  width: number,
  height: number,
  options: CreateCanvasOptions = {
    willReadFrequently: false,
    gl: false,
  },
) {
  const { gl, willReadFrequently } = defaults(options, {
    willReadFrequently: false,
    gl: false,
  });

  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext(gl ? 'webgl' : '2d', {
    willReadFrequently,
  });

  return {
    canvas: canvas as any as TCanvas,
    context: context as CanvasRenderingContext2D | WebGL2RenderingContext,
    d2: !gl ? (context as any as CanvasRenderingContext2D) : undefined,
    gl: gl ? (context as WebGL2RenderingContext) : undefined,
  };
}

export async function tryThenOnBodyClick<T>(callback: () => Promise<T>) {
  try {
    return await callback();
  } catch {
    return await onBodyClick(callback);
  }
}

export async function onBodyClick<T>(callback: () => T) {
  return new Promise<T>((resolve) => {
    $('body').one('click', () => {
      resolve(callback());
    });
  });
}

export function onKeyUp(
  key: KeyboardKeys,
  callback: () => void,
  namespace?: string,
) {
  const handler = (e) => {
    if (e.key === key) callback();
  };

  $(document).on(namespace ? `keyup.${namespace}` : 'keyup', handler);

  return handler;
}

export function documentReady() {
  return new Promise((resolve) => $(resolve));
}

export type KeyboardKeys =
  | 'Backspace'
  | 'Tab'
  | 'Enter'
  | 'Shift'
  | 'Control'
  | 'Alt'
  | 'Pause'
  | 'CapsLock'
  | 'Escape'
  | ' '
  | 'PageUp'
  | 'PageDown'
  | 'End'
  | 'Home'
  | 'ArrowLeft'
  | 'ArrowUp'
  | 'ArrowRight'
  | 'ArrowDown'
  | 'Insert'
  | 'Delete'
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'a'
  | 'b'
  | 'c'
  | 'd'
  | 'e'
  | 'f'
  | 'g'
  | 'h'
  | 'i'
  | 'j'
  | 'k'
  | 'l'
  | 'm'
  | 'n'
  | 'o'
  | 'p'
  | 'q'
  | 'r'
  | 's'
  | 't'
  | 'u'
  | 'v'
  | 'w'
  | 'x'
  | 'y'
  | 'z'
  | 'Meta'
  | 'ContextMenu'
  | 'F1'
  | 'F2'
  | 'F3'
  | 'F4'
  | 'F5'
  | 'F6'
  | 'F7'
  | 'F8'
  | 'F9'
  | 'F10'
  | 'F11'
  | 'F12'
  | 'NumLock'
  | 'ScrollLock';

export type HtmlDocumentEvent =
  | 'click'
  | 'dblclick'
  | 'mousedown'
  | 'mouseup'
  | 'mouseover'
  | 'mousemove'
  | 'mouseout'
  | 'mouseenter'
  | 'mouseleave'
  | 'contextmenu'
  | 'keydown'
  | 'keypress'
  | 'keyup'
  | 'focus'
  | 'blur'
  | 'change'
  | 'input'
  | 'submit'
  | 'reset'
  | 'select'
  | 'load'
  | 'unload'
  | 'resize'
  | 'scroll'
  | 'error'
  | 'beforeunload'
  | 'copy'
  | 'cut'
  | 'paste'
  | 'drag'
  | 'dragstart'
  | 'dragend'
  | 'dragenter'
  | 'dragover'
  | 'dragleave'
  | 'drop'
  | 'play'
  | 'pause'
  | 'ended'
  | 'volumechange'
  | 'timeupdate'
  | 'seeking'
  | 'seeked'
  | 'ratechange'
  | 'durationchange'
  | 'loadedmetadata'
  | 'loadeddata'
  | 'canplay'
  | 'canplaythrough'
  | 'stalled'
  | 'suspend'
  | 'waiting'
  | 'abort'
  | 'hashchange'
  | 'message'
  | 'offline'
  | 'online'
  | 'popstate'
  | 'show'
  | 'storage'
  | 'toggle'
  | 'wheel';
