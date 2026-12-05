import { runCanvasSketch } from '../src/runtime/csketch/index.js';
import { captureSvgContext, captureSvgFrame, serializeSvgContext } from '../src/runtime/svg/index.js';
import { sketchSettingsToCsSettings, SketchSettings } from '../src/types/sketch/SketchSettings.js';
import { RenderContext } from '../src/types/class/RenderContext.js';

async function run() {
  window.DEFAULTS = {} as typeof DEFAULTS;
  window.CONFIG = {} as typeof CONFIG;
  window.ASSETS = {};
  const check = (condition: unknown, message: string) => {
    if (!condition) throw new Error(message);
  };
  const warnings: unknown[][] = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    let renders = 0;
    const settings = sketchSettingsToCsSettings({
      ...SketchSettings,
      svg: true,
      dimensions: { ...SketchSettings.dimensions, width: 120, height: 80, pixelRatio: 1 },
    });
    const manager = await runCanvasSketch(
      ({ context }) =>
        () => {
          renders++;
          const ctx = context as CanvasRenderingContext2D;
          ctx.fillStyle = '#ff0000';
          ctx.fillRect(10, 20, 30, 40);
          ctx.save();
          ctx.translate(4, 5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(10, 10);
          ctx.stroke();
          ctx.restore();
          const gradient = ctx.createLinearGradient(0, 0, 10, 0);
          gradient.addColorStop(0, '#000');
          gradient.addColorStop(1, '#fff');
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, 10, 10);
        },
      settings,
    );
    const ctx = manager.props.context as CanvasRenderingContext2D;
    check(ctx instanceof CanvasRenderingContext2D, 'native context identity');
    const renderContext = new RenderContext(ctx.canvas, ctx);
    check(renderContext.d2 === ctx, 'render context exposes captured 2D context');
    const svg = serializeSvgContext(ctx);
    check(renders === 1, 'export must not rerender');
    check(svg.includes('width="120"') && svg.includes('height="80"'), 'SVG dimensions');
    check(svg.includes('<rect') && svg.includes('<path'), 'shapes were captured');
    check(svg.includes('linearGradient') && svg.includes('stop-color'), 'gradient was captured');
    check(ctx.getImageData(15, 25, 1, 1).data[0] === 255, 'native canvas was drawn');
    check(
      warnings.some((w) => String(w[0]).includes('Some drawing could not be exported')),
      'export warns about best-effort fidelity',
    );
    const { SketchContext } = await import('../src/runtime/class/SketchContext.js');
    const sketchContext = Object.create(SketchContext.prototype) as SketchContext;
    let uiWarning = '';
    sketchContext.runtime = { renderContext } as SketchContext['runtime'];
    sketchContext.ui = {
      showMessage: (_id: string, message: string) => {
        uiWarning = message;
      },
    } as SketchContext['ui'];
    check(sketchContext.serializeSvg().includes('<svg'), 'context integration serializes');
    check(uiWarning.includes('Some drawing could not be exported'), 'context shows export warning');

    ctx.putImageData(ctx.createImageData(1, 1), 0, 0);
    serializeSvgContext(ctx);
    check(
      warnings.some((w) => w.some((v) => String(v).includes('putImageData'))),
      'unsupported drawing is reported',
    );
    ctx.stroke(new Path2D('M0 0 L10 10'));
    serializeSvgContext(ctx);
    check(
      warnings.some((w) => w.some((v) => String(v).includes('Path2D'))),
      'unsupported paths are reported',
    );
    const offscreen = new OffscreenCanvas(2, 2);
    ctx.drawImage(offscreen, 0, 0);
    serializeSvgContext(ctx);
    check(
      warnings.some((w) => w.some((v) => String(v).includes('drawImage source'))),
      'unsupported image sources are reported',
    );
    const source = document.createElement('canvas');
    source.toDataURL = () => {
      throw new Error('test SVG mirror error');
    };
    ctx.drawImage(source, 0, 0);
    serializeSvgContext(ctx);
    check(
      warnings.some((w) => w.some((v) => String(v).includes('test SVG mirror error'))),
      'mirror errors are reported without breaking native drawing',
    );
    let nativeError = false;
    try {
      ctx.arc(0, 0, -1, 0, 1);
    } catch {
      nativeError = true;
    }
    check(nativeError, 'native drawing errors propagate');
    ctx.canvas.width = 50;
    ctx.canvas.height = 40;
    ctx.fillRect(1, 1, 2, 2);
    const resized = serializeSvgContext(ctx);
    check(
      resized.includes('width="50"') && resized.includes('height="40"'),
      'resize resets capture',
    );
    check(!resized.includes('width="30"'), 'resize discards old drawing');
    manager.destroy();
    const animated = await runCanvasSketch(
      ({ context }) => () => (context as CanvasRenderingContext2D).fillRect(0, 0, 7, 9),
      { ...settings, animate: true },
    );
    const animatedContext = animated.props.context as CanvasRenderingContext2D;
    let animatedCaptureUnavailable = false;
    try {
      serializeSvgContext(animatedContext);
    } catch (error) {
      animatedCaptureUnavailable = error instanceof Error && error.message.includes('SVG capture is unavailable');
    }
    check(animatedCaptureUnavailable, 'animated capture does not accumulate frames');
    animated.pause();
    animatedContext.fillStyle = '#ff0000';
    const animatedSvg = captureSvgFrame(animatedContext, () => animated.render());
    check(animatedSvg.includes('<rect') && animatedSvg.includes('width="7"'),
      'animated frame captures drawing after pause');
    check(animatedSvg.includes('#ff0000'), 'animated frame inherits the current canvas style');
    animatedContext.fillRect(0, 0, 12, 12);
    check(!serializeSvgContext(animatedContext).includes('width="12"'),
      'animated capture stops recording after the frame');
    animated.destroy();

    const bounded = captureSvgContext(document.createElement('canvas').getContext('2d'));
    for (let i = 0; i < 49999; i++) bounded.lineWidth = 1;
    bounded.clearRect(0, 0, bounded.canvas.width, bounded.canvas.height);
    for (let i = 0; i < 2; i++) bounded.lineWidth = 1;
    serializeSvgContext(bounded);
    check(
      !warnings.some((w) => w.some((v) => String(v).includes('Capture stopped after'))),
      'full clear resets the operation budget',
    );
    for (let i = 0; i < 50001; i++) bounded.lineWidth = 1;
    serializeSvgContext(bounded);
    check(
      warnings.some((w) => w.some((v) => String(v).includes('Capture stopped after'))),
      'capture limit is reported',
    );

    let threw = false;
    try {
      serializeSvgContext(document.createElement('canvas').getContext('2d'));
    } catch (error) {
      threw = String(error).includes('SVG capture is unavailable');
    }
    check(threw, 'disabled capture must fail explicitly');
  } finally {
    console.warn = originalWarn;
  }
}

run().then(
  () => {
    document.body.textContent = 'SVG_TEST_PASSED';
  },
  (error) => {
    document.body.textContent = `SVG_TEST_FAILED: ${error.stack || error}`;
  },
);
