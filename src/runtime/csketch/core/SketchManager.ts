import { isBrowser, defined, isWebGLContext, is2DContext, rightNow } from '../util.js';
import { getTimeStamp } from '../export.js';
import { checkSettings } from '../accessibility.js';
import resizeCanvas from './resizeCanvas.js';
import createCanvas from './createCanvas.js';
import {
  CanvasSketchCallback,
  CanvasSketchProps,
  CanvasSketchSettings,
  CanvasSketchWindow,
  CreateSketch,
  ExportFrameOpt,
  ExportOptions,
  GetTimePropsSettings,
  P5Constructor,
  P5ConstructorWithPreload,
  RenderResult,
  SizeProps,
  Sketch,
  SketchObject,
  TimeProps,
} from '../types.js';
import _ from 'lodash';
import { captureSvgContext } from '../../svg/index.js';

function isSketchObject(sketch: Sketch | null | undefined): sketch is SketchObject {
  return typeof sketch === 'object' && sketch !== null;
}

function isP5Constructor(setting: unknown): setting is P5Constructor {
  return typeof setting === 'function';
}

function isP5ConstructorWithPreload(setting: unknown): setting is P5ConstructorWithPreload {
  return typeof setting === 'object' && setting !== null && 'p5' in setting;
}

function isP5Instance(setting: unknown): setting is NonNullable<CanvasSketchProps['p5']> {
  return typeof setting === 'object' && setting !== null && 'redraw' in setting;
}

class SketchManager {
  _settings: CanvasSketchSettings;
  _props: CanvasSketchProps;
  _sketch?: Sketch | null;
  _raf: number | null;
  _recordTimeout: ReturnType<typeof setTimeout> | null;
  _lastRedrawResult: RenderResult;
  _isP5Resizing: boolean;
  _animateHandler: FrameRequestCallback;
  _resizeHandler: () => void;
  _lastTime = 0;
  onTimingBoundary?: () => void;

  constructor() {
    this._settings = {} as CanvasSketchSettings;
    this._props = {} as CanvasSketchProps;
    this._sketch = undefined;
    this._raf = null;
    this._recordTimeout = null;

    // Some hacky things required to get around p5.js structure
    this._lastRedrawResult = undefined;
    this._isP5Resizing = false;

    this._animateHandler = () => this.animate();

    this._resizeHandler = () => {
      const changed = this.resize();
      // Only re-render when size actually changes
      if (changed) {
        this.render();
      }
    };
  }

  get sketch() {
    return this._sketch;
  }

  get settings() {
    return this._settings;
  }

  get props() {
    return this._props;
  }

  _computePlayhead(currentTime: number, duration: number) {
    const hasDuration = typeof duration === 'number' && isFinite(duration);
    return hasDuration ? currentTime / duration : 0;
  }

  _computeFrame(playhead: number, time: number, totalFrames: number, fps: number) {
    return isFinite(totalFrames) && totalFrames > 1
      ? Math.floor(playhead * (totalFrames - 1))
      : Math.floor(fps * time);
  }

  _computeCurrentFrame() {
    return this._computeFrame(
      this.props.playhead,
      this.props.time,
      this.props.totalFrames,
      this.props.fps,
    );
  }

  _getSizeProps(): SizeProps {
    const props = this.props;
    return {
      width: props.width,
      height: props.height,
      pixelRatio: props.pixelRatio,
      canvasWidth: props.canvasWidth,
      canvasHeight: props.canvasHeight,
      viewportWidth: props.viewportWidth,
      viewportHeight: props.viewportHeight,
    };
  }

  run() {
    if (!this.sketch) throw new Error('should wait until sketch is loaded before trying to play()');

    // Start an animation frame loop if necessary
    if (this.settings.playing !== false) {
      this.play();
    }

    // Let's let this warning hang around for a few versions...
    if (
      isSketchObject(this.sketch) &&
      typeof (this.sketch as SketchObject & { dispose?: () => void }).dispose === 'function'
    ) {
      console.warn('In canvas-sketch@0.0.23 the dispose() event has been renamed to unload()');
    }

    // In case we aren't playing or animated, make sure we still trigger begin message...
    if (!this.props.started) {
      this._signalBegin();
      this.props.started = true;
    }

    // Render an initial frame
    this.tick();
    this.render();
    return this;
  }

  _cancelTimeouts() {
    if (
      this._raf != null &&
      typeof window !== 'undefined' &&
      typeof window.cancelAnimationFrame === 'function'
    ) {
      window.cancelAnimationFrame(this._raf);
      this._raf = null;
    }
    if (this._recordTimeout != null) {
      clearTimeout(this._recordTimeout);
      this._recordTimeout = null;
    }
  }

  play() {
    let animate = this.settings.animate;
    if ('animation' in this.settings) {
      animate = true;
      console.warn('[canvas-sketch] { animation } has been renamed to { animate }');
    }
    if (!animate) return;
    if (!isBrowser()) {
      console.error('[canvas-sketch] WARN: Using { animate } in Node.js is not yet supported');
      return;
    }
    if (this.props.playing) return;
    if (!this.props.started) {
      this._signalBegin();
      this.props.started = true;
    }

    // console.log('play', this.props.time)

    // Start a render loop
    this.props.playing = true;
    this.onTimingBoundary?.();
    this._cancelTimeouts();
    this._lastTime = rightNow();
    this._raf = window.requestAnimationFrame(this._animateHandler);
  }

  pause() {
    this.props.playing = false;
    this.onTimingBoundary?.();

    this._cancelTimeouts();
  }

  togglePlay() {
    if (this.props.playing) this.pause();
    else this.play();
  }

  // Stop and reset to frame zero
  stop() {
    this.pause();
    this.props.frame = 0;
    this.props.playhead = 0;
    this.props.time = 0;
    this.props.deltaTime = 0;
    this.props.started = false;
    this.render();
  }

  _signalBegin() {
    if (isSketchObject(this.sketch) && typeof this.sketch.begin === 'function') {
      const sketch = this.sketch;
      this._wrapContextScale((props) => sketch.begin(props));
    }
  }

  _signalEnd() {
    if (isSketchObject(this.sketch) && typeof this.sketch.end === 'function') {
      const sketch = this.sketch;
      this._wrapContextScale((props) => sketch.end(props));
    }
  }

  _createExportOptions(opt: ExportFrameOpt = {}): ExportOptions {
    return {
      sequence: opt.sequence,
      save: opt.save,
      fps: this.props.fps,
      frame: opt.sequence ? this.props.frame : undefined,
      file: this.settings.file,
      name: this.settings.name,
      prefix: this.settings.prefix,
      suffix: this.settings.suffix,
      encoding: this.settings.encoding,
      encodingQuality: this.settings.encodingQuality,
      timeStamp: opt.timeStamp || getTimeStamp(),
      totalFrames: isFinite(this.props.totalFrames) ? Math.max(0, this.props.totalFrames) : 1000,
    };
  }

  _wrapContextScale(cb: CanvasSketchCallback) {
    this._preRender();
    cb(this.props);
    this._postRender();
  }

  _preRender() {
    const props = this.props;

    // Scale context for unit sizing
    if (is2DContext(props.context) && !props.p5) {
      props.context.save();
      if (this.settings.scaleContext !== false) {
        props.context.scale(props.scaleX, props.scaleY);
      }
    } else if (props.p5) {
      props.p5.scale(props.scaleX / props.pixelRatio, props.scaleY / props.pixelRatio);
    }
  }

  _postRender() {
    const props = this.props;

    if (is2DContext(props.context) && !props.p5) {
      props.context.restore();
    }

    // Flush by default, this may be revisited at a later point.
    // We do this to ensure toDataURL can be called immediately after.
    // Most likely browsers already handle this, so we may revisit this and
    // remove it if it improves performance without usability issues.
    if (props.gl && this.settings.flush !== false && !props.p5) {
      props.gl.flush();
    }
  }

  tick() {
    if (isSketchObject(this.sketch) && typeof this.sketch.tick === 'function') {
      this._preRender();
      this.sketch.tick(this.props);
      this._postRender();
    }
  }

  render() {
    if (this.props.p5) {
      this._lastRedrawResult = undefined;
      this.props.p5.redraw();
      return this._lastRedrawResult;
    } else {
      return this.submitDrawCall();
    }
  }

  submitDrawCall() {
    if (!this.sketch) return;

    const props = this.props;
    this._preRender();

    let drawResult;

    if (typeof this.sketch === 'function') {
      drawResult = this.sketch(props);
    } else if (isSketchObject(this.sketch) && typeof this.sketch.render === 'function') {
      drawResult = this.sketch.render(props);
    }

    this._postRender();

    return drawResult;
  }

  update(opt: CanvasSketchSettings = {} as CanvasSketchSettings, canvas: HTMLCanvasElement = null) {
    // Currently update() is only focused on resizing,
    // but later we will support other options like switching
    // frames and such.
    const notYetSupported = ['animate'];

    Object.keys(opt).forEach((key) => {
      if (notYetSupported.indexOf(key) >= 0) {
        throw new Error(`Sorry, the { ${key} } option is not yet supported with update().`);
      }
    });

    // Merge new options into settings
    Object.assign(
      this._settings,
      Object.fromEntries(Object.entries(opt).filter(([, value]) => typeof value !== 'undefined')),
    );

    // Merge in time props
    const timeOpts = Object.assign({}, this._settings, opt);
    if ('time' in opt && 'frame' in opt)
      throw new Error('You should specify { time } or { frame } but not both');
    else if ('time' in opt) delete timeOpts.frame;
    else if ('frame' in opt) delete timeOpts.time;
    if ('duration' in opt && 'totalFrames' in opt)
      throw new Error('You should specify { duration } or { totalFrames } but not both');
    else if ('duration' in opt) delete timeOpts.totalFrames;
    else if ('totalFrames' in opt) delete timeOpts.duration;

    const timeProps = this.getTimeProps(timeOpts as GetTimePropsSettings);
    Object.assign(this._props, timeProps);

    // Special case to support P5.js
    if (isP5Instance(opt.p5)) {
      this.props.p5 = opt.p5;
      this.props.p5.draw = () => {
        if (this._isP5Resizing) return;
        this._lastRedrawResult = this.submitDrawCall();
      };
    }

    // Update playing state if necessary
    if ('playing' in opt) {
      if (opt.playing) this.play();
      else this.pause();
    }

    checkSettings(this._settings);

    // Draw new frame
    this.resize();
    this.render();
    return this.props as unknown as CanvasSketchProps;
  }

  resize() {
    const oldSizes = this._getSizeProps();

    const settings = this.settings;
    const props = this.props;

    // Recompute new properties based on current setup
    const newProps = resizeCanvas(props, settings);

    // Assign to current props
    Object.assign(this._props, newProps);

    // Now we actually update the canvas width/height and style props
    const { pixelRatio, canvasWidth, canvasHeight, styleWidth, styleHeight } = this.props;

    // Update canvas settings
    const canvas = this.props.canvas;
    if (canvas && settings.resizeCanvas !== false) {
      if (props.p5) {
        // P5.js specific edge case
        if (canvas.width !== canvasWidth || canvas.height !== canvasHeight) {
          this._isP5Resizing = true;
          // This causes a re-draw :\ so we ignore draws in the mean time... sorta hacky
          props.p5.pixelDensity(pixelRatio);
          props.p5.resizeCanvas(canvasWidth / pixelRatio, canvasHeight / pixelRatio, false);
          this._isP5Resizing = false;
        }
      } else {
        // Force canvas size
        if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
        if (canvas.height !== canvasHeight) canvas.height = canvasHeight;
      }
      // Update canvas style
      if (isBrowser() && settings.styleCanvas !== false) {
        canvas.style.width = `${styleWidth}px`;
        canvas.style.height = `${styleHeight}px`;
      }
    }

    const newSizes = this._getSizeProps();
    let changed = !_.isEqual(oldSizes, newSizes);
    if (changed) {
      this._sizeChanged();
    }
    return changed;
  }

  _sizeChanged() {
    // Send resize event to sketch
    if (isSketchObject(this.sketch) && typeof this.sketch.resize === 'function') {
      this.sketch.resize(this.props);
    }
  }

  animate() {
    if (!this.props.playing) return;
    if (!isBrowser()) {
      console.error('[canvas-sketch] WARN: Animation in Node.js is not yet supported');
      return;
    }
    this._raf = window.requestAnimationFrame(this._animateHandler);

    let now = rightNow();

    const fps = this.props.fps;
    const frameIntervalMS = 1000 / fps;
    let deltaTimeMS = now - this._lastTime;

    const duration = this.props.duration;
    const hasDuration = typeof duration === 'number' && isFinite(duration);

    let isNewFrame = true;
    const playbackRate = this.settings.playbackRate;
    if (playbackRate === 'fixed') {
      deltaTimeMS = frameIntervalMS;
    } else if (playbackRate === 'throttle') {
      if (deltaTimeMS > frameIntervalMS) {
        now = now - (deltaTimeMS % frameIntervalMS);
        this._lastTime = now;
      } else {
        isNewFrame = false;
      }
    } else {
      this._lastTime = now;
    }

    const deltaTime = deltaTimeMS / 1000;
    let newTime = this.props.time + deltaTime * this.props.timeScale;

    // Handle reverse time scale
    if (newTime < 0 && hasDuration) {
      newTime = duration + newTime;
    }

    // Re-start animation
    let isFinished = false;
    let isLoopStart = false;

    const looping = this.settings.loop !== false;

    if (hasDuration && newTime >= duration) {
      // Re-start animation
      if (looping) {
        isNewFrame = true;
        newTime = newTime % duration;
        isLoopStart = true;
      } else {
        isNewFrame = false;
        newTime = duration;
        isFinished = true;
      }

      this._signalEnd();
    }

    if (isNewFrame) {
      this.props.deltaTime = deltaTime;
      this.props.time = newTime;
      this.props.playhead = this._computePlayhead(newTime, duration);
      const lastFrame = this.props.frame;
      this.props.frame = this._computeCurrentFrame();
      if (isLoopStart) this._signalBegin();
      if (lastFrame !== this.props.frame) this.tick();
      this.render();
      this.props.deltaTime = 0;
    }

    if (isFinished) {
      this.pause();
    }
  }

  dispatch(cb: CanvasSketchCallback) {
    if (typeof cb !== 'function') throw new Error('must pass function into dispatch()');
    cb(this.props);
    this.render();
  }

  mount() {
    this._appendCanvasIfNeeded();
  }

  unmount() {
    if (isBrowser()) window.removeEventListener('resize', this._resizeHandler);
    if (this.props.canvas.parentElement)
      this.props.canvas.parentElement.removeChild(this.props.canvas);
  }

  _appendCanvasIfNeeded() {
    if (!isBrowser()) return;
    if (this.settings.parent !== false && this.props.canvas && !this.props.canvas.parentElement) {
      const defaultParent = this.settings.parent || document.body;
      defaultParent.appendChild(this.props.canvas);
    }
  }

  _setupGLKey() {
    if (this.props.context) {
      if (isWebGLContext(this.props.context)) {
        this._props.gl = this.props.context as CanvasSketchProps['gl'];
      } else {
        delete this._props.gl;
      }
    }
  }

  getTimeProps(settings: GetTimePropsSettings = {}): TimeProps {
    // Get timing data
    let duration = settings.duration;
    let totalFrames = settings.totalFrames;
    const timeScale = defined(settings.timeScale, 1);
    const fps = defined(settings.fps, 24);
    const hasDuration = typeof duration === 'number' && isFinite(duration);
    const hasTotalFrames = typeof totalFrames === 'number' && isFinite(totalFrames);

    const totalFramesFromDuration = hasDuration ? Math.floor(fps * duration) : undefined;
    const durationFromTotalFrames = hasTotalFrames ? totalFrames / fps : undefined;
    if (hasDuration && hasTotalFrames && totalFramesFromDuration !== totalFrames) {
      throw new Error(
        'You should specify either duration or totalFrames, but not both. Or, they must match exactly.',
      );
    }

    if (typeof settings.dimensions === 'undefined' && typeof settings.units !== 'undefined') {
      console.warn(
        `You've specified a { units } setting but no { dimension }, so the units will be ignored.`,
      );
    }

    totalFrames = defined(totalFrames, totalFramesFromDuration, Infinity);
    duration = defined(duration, durationFromTotalFrames, Infinity);

    const startTime = settings.time;
    const startFrame = settings.frame;
    const hasStartTime = typeof startTime === 'number' && isFinite(startTime);
    const hasStartFrame = typeof startFrame === 'number' && isFinite(startFrame);

    // start at zero unless user specifies frame or time (but not both mismatched)
    let time = 0;
    let frame = 0;
    let playhead = 0;
    if (hasStartTime && hasStartFrame) {
      throw new Error('You should specify either start frame or time, but not both.');
    } else if (hasStartTime) {
      // User specifies time, we infer frames from FPS
      time = startTime;
      playhead = this._computePlayhead(time, duration);
      frame = this._computeFrame(playhead, time, totalFrames, fps);
    } else if (hasStartFrame) {
      // User specifies frame number, we infer time from FPS
      frame = startFrame;
      time = frame / fps;
      playhead = this._computePlayhead(time, duration);
    }

    return {
      playhead,
      time,
      frame,
      duration,
      totalFrames,
      fps,
      timeScale,
    };
  }

  setup(settings: CanvasSketchSettings = {} as CanvasSketchSettings) {
    if (this.sketch) throw new Error('Multiple setup() calls not yet supported.');

    this._settings = Object.assign({}, settings, this._settings);

    checkSettings(this._settings);

    // Get initial canvas & context
    const { context, canvas } = createCanvas(this._settings);

    const timeProps = this.getTimeProps(this._settings as GetTimePropsSettings);

    // Initial render state features
    this._props = {
      ...timeProps,
      canvas,
      context,
      gl: undefined as CanvasSketchProps['gl'],
      deltaTime: 0,
      started: false,
      exporting: false,
      playing: false,
      recording: false,
      settings: this.settings,
      data: 'data' in this.settings ? this.settings.data : undefined,

      // Export some specific actions to the sketch
      render: () => this.render(),
      togglePlay: () => this.togglePlay(),
      dispatch: (cb) => this.dispatch(cb),
      tick: () => this.tick(),
      resize: () => this.resize(),
      update: (opt) => this.update(opt),
      play: () => this.play(),
      pause: () => this.pause(),
      stop: () => this.stop(),
    } as unknown as CanvasSketchProps;

    // For WebGL sketches, a gl variable reads a bit better
    this._setupGLKey();

    // Trigger initial resize now so that canvas is already sized
    // by the time we load the sketch
    this.resize();

    if (this.settings.context === '2d' && !this.settings.p5 && context) {
      this._props.context = captureSvgContext(context as CanvasRenderingContext2D, !!this.settings.svg && !this.settings.animate);
    }
  }

  async loadAndRun(canvasSketch: CreateSketch, newSettings?: CanvasSketchSettings): Promise<this> {
    await this.load(canvasSketch, newSettings);
    this.run();
    return this;
  }

  unload() {
    this.pause();
    if (!this.sketch) return;
    if (isSketchObject(this.sketch) && typeof this.sketch.unload === 'function') {
      const sketch = this.sketch;
      this._wrapContextScale((props) => sketch.unload(props));
    }
    this._sketch = null;
  }

  destroy() {
    this.unload();
    this.unmount();
  }

  async load(createSketch: CreateSketch, newSettings?: CanvasSketchSettings): Promise<this> {
    // User didn't specify a function
    if (typeof createSketch !== 'function') {
      throw new Error(
        'The function must take in a function as the first parameter. Example:\n  canvasSketcher(() => { ... }, settings)',
      );
    }

    if (this.sketch) {
      this.unload();
    }

    if (typeof newSettings !== 'undefined') {
      this.update(newSettings);
    }

    // This is a bit of a tricky case; we set up the auto-scaling here
    // in case the user decides to render anything to the context *before* the
    // render() function... However, users should instead use begin() function for that.
    this._preRender();

    let preload = Promise.resolve();

    // Because of P5.js's unusual structure, we have to do a bit of
    // library-specific changes to support it properly.
    if (this.settings.p5) {
      if (!isBrowser()) {
        throw new Error('[canvas-sketch] ERROR: Using p5.js in Node.js is not supported');
      }
      preload = new Promise((resolve) => {
        let P5Constructor = this.settings.p5;
        let preload;
        if (isP5ConstructorWithPreload(P5Constructor)) {
          preload = P5Constructor.preload;
          P5Constructor = P5Constructor.p5;
        }

        // The sketch setup; disable loop, set sizing, etc.
        const p5Sketch = (p5) => {
          // Hook in preload if necessary
          if (preload) p5.preload = () => preload(p5);
          p5.setup = () => {
            const props = this.props;
            const isGL = this.settings.context === 'webgl';
            const renderer = isGL ? p5.WEBGL : p5.P2D;
            p5.noLoop();
            p5.pixelDensity(props.pixelRatio);
            p5.createCanvas(props.viewportWidth, props.viewportHeight, renderer);
            if (isGL && this.settings.attributes) {
              p5.setAttributes(this.settings.attributes);
            }

            this.update(
              {
                p5,
                context: p5._renderer.drawingContext,
              },
              p5.canvas,
            );
            resolve();
          };
        };

        // Support global and instance P5.js modes
        if (isP5Constructor(P5Constructor)) {
          new P5Constructor(p5Sketch);
        } else {
          if (typeof (window as CanvasSketchWindow).createCanvas !== 'function') {
            throw new Error(
              "{ p5 } setting is passed but can't find p5.js in global (window) scope. Maybe you did not create it globally?\nnew p5(); // <-- attaches to global scope",
            );
          }
          p5Sketch(window as unknown as Parameters<typeof p5Sketch>[0]);
        }
      });
    }

    try {
      await preload;

      // Load the user's sketch
      const sketch = (await Promise.resolve(createSketch(this.props))) || {};
      this._sketch = sketch;

      // Once the sketch is loaded we can add the events
      if (isBrowser()) window.addEventListener('resize', this._resizeHandler);

      this._postRender();

      // The initial resize() in the constructor will not have
      // triggered a resize() event on the sketch, since it was before
      // the sketch was loaded. So we send the signal here, allowing
      // users to react to the initial size before first render.
      this._sizeChanged();
      return this;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(
        'Could not start sketch, the async loading function rejected with an error:\n    Error: ' +
          message,
      );
      throw err;
    }
  }
}

export default SketchManager;
