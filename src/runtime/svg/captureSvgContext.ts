import { Context } from 'svgcanvas';

type SvgContext = Context & Record<string, any>;
type Capture = { serialize: () => string; captureFrame: (render: () => void) => string };

const captures = new WeakMap<CanvasRenderingContext2D, Capture>();
const maxOperations = 50000;
const mirroredMethods = new Set([
  'save',
  'restore',
  'scale',
  'rotate',
  'translate',
  'transform',
  'setTransform',
  'resetTransform',
  'beginPath',
  'closePath',
  'moveTo',
  'lineTo',
  'bezierCurveTo',
  'quadraticCurveTo',
  'arc',
  'arcTo',
  'ellipse',
  'rect',
  'roundRect',
  'fill',
  'stroke',
  'clip',
  'fillRect',
  'strokeRect',
  'clearRect',
  'fillText',
  'strokeText',
  'drawImage',
  'setLineDash',
]);
const readMethods = new Set([
  'measureText',
  'getTransform',
  'getLineDash',
  'getImageData',
  'createImageData',
  'isPointInPath',
  'isPointInStroke',
  'getContextAttributes',
]);
const mirroredStyles = new Set([
  'fillStyle',
  'strokeStyle',
  'lineWidth',
  'lineCap',
  'lineJoin',
  'miterLimit',
  'globalAlpha',
  'font',
  'textAlign',
  'textBaseline',
  'lineDashOffset',
]);
const factories = new Set(['createLinearGradient', 'createRadialGradient', 'createPattern']);

/**
 * Mirror calls made through the supplied context, while the real canvas remains authoritative.
 * Calls made through another reference to the native context cannot be observed.
 */
export function captureSvgContext(native: CanvasRenderingContext2D, continuous = true): CanvasRenderingContext2D {
  let width = native.canvas.width;
  let height = native.canvas.height;
  let svg = new Context(width, height) as SvgContext;
  let operations = 0;
  let issues = new Set<string>();
  const nativeValues = new WeakMap<object, object>();
  let svgValues = new WeakMap<object, object>();
  const methods = new Map<PropertyKey, (...args: unknown[]) => unknown>();
  let active = continuous;
  let captured = continuous;

  function resetIfResized() {
    if (native.canvas.width === width && native.canvas.height === height) return;
    width = native.canvas.width;
    height = native.canvas.height;
    svg = new Context(width, height) as SvgContext;
    operations = 0;
    issues = new Set();
    svgValues = new WeakMap();
  }

  function issue(message: string) {
    if (issues.size < 30) issues.add(message);
    else issues.add('Additional SVG capture issues were omitted.');
  }

  function mirror(action: string, callback: () => void) {
    if (operations >= maxOperations) {
      issues.add(
        `Capture stopped after ${maxOperations} operations; restart the sketch to capture again.`,
      );
      return false;
    }
    operations++;
    try {
      callback();
      return true;
    } catch (error) {
      issue(`${action}: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  function wrapValue(value: object, svgValue: object) {
    const wrapped = new Proxy(value, {
      get(target, key) {
        const member = Reflect.get(target, key, target);
        if (typeof member !== 'function') return member;
        return (...args: unknown[]) => {
          const result = member.apply(target, args);
          if (active) mirror(String(key), () => (svgValue as any)[key](...args));
          return result;
        };
      },
    });
    nativeValues.set(wrapped, value);
    svgValues.set(wrapped, svgValue);
    svgValues.set(value, svgValue);
    return wrapped;
  }

  const proxy = new Proxy(native, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (typeof value !== 'function') return value;
      const cached = methods.get(key);
      if (cached) return cached;
      const method = (...args: unknown[]) => {
        if (!active)
          return value.apply(target, args.map((arg) =>
            typeof arg === 'object' && arg !== null ? (nativeValues.get(arg) ?? arg) : arg,
          ));
        resetIfResized();
        const result = value.apply(
          target,
          args.map((arg) =>
            typeof arg === 'object' && arg !== null ? (nativeValues.get(arg) ?? arg) : arg,
          ),
        );
        const name = String(key);
        if (factories.has(name)) {
          if (
            name === 'createPattern' &&
            !['CANVAS', 'IMG'].includes((args[0] as Element)?.nodeName)
          ) {
            issue('createPattern source is not supported.');
            return result;
          }
          let mirrorValue: object;
          mirror(name, () => {
            mirrorValue = svg[name](...args);
          });
          return result && mirrorValue ? wrapValue(result, mirrorValue) : result;
        }
        if (mirroredMethods.has(name)) {
          if (
            ['fill', 'stroke', 'clip'].includes(name) &&
            args.some((arg) => typeof arg === 'object' && arg !== null)
          ) {
            issue(`${name} with Path2D is not supported.`);
          } else if (
            name === 'drawImage' &&
            !['CANVAS', 'IMG'].includes((args[0] as Element)?.nodeName)
          ) {
            issue('drawImage source is not supported.');
          } else {
            if (name === 'clearRect') issue('clearRect may not preserve transparency or clipping.');
            if (['fill', 'clip'].includes(name) && args.includes('evenodd'))
              issue(`${name} with the evenodd rule may not be represented.`);
            const mirrored = mirror(name, () => svg[name](...args));
            if (
              name === 'clearRect' &&
              mirrored &&
              args[0] === 0 &&
              args[1] === 0 &&
              args[2] === width &&
              args[3] === height &&
              target.getTransform().isIdentity
            ) {
              operations = 0;
            }
          }
        } else if (!readMethods.has(name)) {
          issue(`${name} is not captured.`);
        }
        return result;
      };
      methods.set(key, method);
      return method;
    },
    set(target, key, value) {
      const nativeValue =
        typeof value === 'object' && value !== null ? (nativeValues.get(value) ?? value) : value;
      if (!active) return Reflect.set(target, key, nativeValue, target);
      resetIfResized();
      const success = Reflect.set(target, key, nativeValue, target);
      const name = String(key);
      if (mirroredStyles.has(name)) {
        const svgValue = typeof value === 'object' && value !== null ? svgValues.get(value) : value;
        if (svgValue === undefined) issue(`${name} uses an unsupported or stale gradient/pattern.`);
        else
          mirror(name, () => {
            svg[name] = svgValue;
          });
      } else if (!['imageSmoothingEnabled', 'imageSmoothingQuality'].includes(name)) {
        issue(`${name} may not be represented.`);
      }
      return success;
    },
  });

  captures.set(proxy, {
    serialize() {
      if (!captured) throw new Error('SVG capture is unavailable until a frame is captured.');
      resetIfResized();
      console.warn(
        'Some drawing could not be exported to SVG; SVG export is best-effort.',
        ...issues,
      );
      return svg.getSerializedSvg();
    },
    captureFrame(render) {
      width = native.canvas.width;
      height = native.canvas.height;
      svg = new Context(width, height) as SvgContext;
      operations = 0;
      issues = new Set();
      svgValues = new WeakMap();
      captured = false;
      active = true;
      try {
        const transform = native.getTransform();
        mirror('setTransform', () => svg.setTransform(transform.a, transform.b, transform.c, transform.d, transform.e, transform.f));
        mirror('setLineDash', () => svg.setLineDash(native.getLineDash()));
        for (const name of mirroredStyles) {
          const value = Reflect.get(native, name, native);
          if (typeof value === 'object' && value !== null) issue(`${name} uses an unsupported or stale gradient/pattern.`);
          else mirror(name, () => { svg[name] = value; });
        }
        render();
        captured = true;
        return captures.get(proxy)!.serialize();
      } finally {
        active = continuous;
      }
    },
  });
  return proxy;
}

/** Capture one render through an SVG-enabled context. */
export function captureSvgFrame(context: CanvasRenderingContext2D | undefined, render: () => void): string {
  const capture = context && captures.get(context);
  if (!capture) throw new Error('SVG capture requires a 2D canvas without p5.');
  return capture.captureFrame(render);
}

/** Serialize a context created by captureSvgContext, or throw if capture is unavailable. */
export function serializeSvgContext(context?: CanvasRenderingContext2D): string {
  const capture = context && captures.get(context);
  if (!capture) {
    throw new Error(
      'SVG capture is unavailable. Enable svg on a 2D sketch before starting it; WebGL and p5 are not captured.',
    );
  }
  return capture.serialize();
}
