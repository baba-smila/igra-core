import { CreateCanvasSettings, CanvasContext, PixelatedContext } from '../types.js';
import { isBrowser } from '../util.js';

function createCanvasElement() {
  if (!isBrowser()) {
    throw new Error(
      'It appears you are runing from Node.js or a non-browser environment. Try passing in an existing { canvas } interface instead.',
    );
  }
  return document.createElement('canvas');
}

export default function createCanvas<Settings extends CreateCanvasSettings>(
  settings: Settings = {} as Settings,
) {
  let canvas = createCanvasElement();
  let context = getCanvasContext(
    settings.context,
    Object.assign({}, settings.attributes, { canvas }),
  ) as CanvasContext | null;

  // Apply pixelation to canvas if necessary, this is mostly a convenience utility
  if (settings.pixelated) {
    const pixelatedContext = context as PixelatedContext;
    pixelatedContext.imageSmoothingEnabled = false;
    pixelatedContext.mozImageSmoothingEnabled = false;
    pixelatedContext.oImageSmoothingEnabled = false;
    pixelatedContext.webkitImageSmoothingEnabled = false;
    pixelatedContext.msImageSmoothingEnabled = false;
    canvas.style['image-rendering'] = 'pixelated';
  }

  return {
    canvas,
    context,
  } as {
    canvas: HTMLCanvasElement;
    context: CanvasContext;
  };
}

function getCanvasContext(type, opts) {
  if (typeof type !== 'string') {
    throw new TypeError('must specify type string');
  }

  opts = opts || {};

  if (typeof document === 'undefined' && !opts.canvas) {
    return null; // check for Node
  }

  var canvas = opts.canvas || document.createElement('canvas');
  if (typeof opts.width === 'number') {
    canvas.width = opts.width;
  }
  if (typeof opts.height === 'number') {
    canvas.height = opts.height;
  }

  var attribs = opts;
  var gl;
  try {
    var names = [type];
    // prefix GL contexts
    if (type.indexOf('webgl') === 0) {
      names.push('experimental-' + type);
    }

    for (var i = 0; i < names.length; i++) {
      gl = canvas.getContext(names[i], attribs);
      if (gl) return gl;
    }
  } catch (e) {
    gl = null;
  }
  return gl || null; // ensure null on fail
}
