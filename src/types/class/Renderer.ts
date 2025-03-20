import { UpdatableOptions, Updatable } from './Updatable.js';
import { Canvas, createCanvas } from '@core/dom.js';
import { VideoResourceInstance } from '@core/resources/index.js';
import { Disposable } from '@core/types/index.js';

export type RendererOptions = UpdatableOptions & {
  enable?: boolean;
  render?: boolean;
  invert?: boolean;
  fps?: number;
};

export const RendererOptions: RendererOptions = {
  ...UpdatableOptions,
  enable: false,
  render: true,
  invert: false,
  fps: 24,
};

export abstract class Renderer<TData = any>
  extends Updatable<TData>
  implements Disposable
{
  constructor(
    options: RendererOptions,
    resource: VideoResourceInstance,
    namespace: string = null,
  ) {
    super(options, namespace);

    this.options = options;
    this.video = resource;
    this.width = resource.width;
    this.height = resource.height;
  }

  declare options: RendererOptions;
  video: VideoResourceInstance;
  width: number;
  height: number;
  canvas: Canvas;
  context: CanvasRenderingContext2D;

  async dispose() {
    super.dispose();

    clearInterval(this._interval);
  }

  async init() {
    super.init();

    this.createElements();

    return this;
  }

  private _interval: any;
  protected startInterval() {
    this._interval = setInterval(() => {
      this.internalUpdate();
    }, 1000 / this.options.fps);
  }

  abstract render(): Promise<void>;
  protected async internalUpdate(): Promise<void> {
    if (!this.options.enable) return;

    this.render();

    if (this.options.invert) this.invert(true);
  }

  protected createElements() {
    const { canvas, context } = createCanvas(this.width, this.height);

    this.canvas = canvas;
    this.context = context;
  }

  protected invert(permanent: boolean) {
    if (!permanent) this.context.save();
    this.context.translate(this.width, 0);
    this.context.scale(-1, 1);
    if (!permanent) this.context.restore();
  }

  protected clear() {
    this.context.clearRect(0, 0, this.width, this.height);
  }
}
