import { UpdatableOptions, Updatable } from './Updatable.js';
import { Canvas, createCanvas } from '@core/dom.js';
import { Video } from '@core/resources/index.js';
import { IDisposable } from '@core/types/interfaces/index.js';

export type RendererOptions = UpdatableOptions & {
  enable?: boolean;
  render?: boolean;
  fps?: number;
};

export const RendererOptions: RendererOptions = {
  ...UpdatableOptions,
  enable: false,
  fps: 24,
};

export abstract class Renderer<TData = any>
  extends Updatable<TData>
  implements IDisposable
{
  constructor(
    options: RendererOptions,
    video: Video,
    namespace: string = null,
  ) {
    super(options, namespace);

    this.options = options;
    this.video = video;
    this.width = video.width;
    this.height = video.height;
  }

  declare options: RendererOptions;
  video: Video;
  width: number;
  height: number;
  canvas: Canvas;
  context: CanvasRenderingContext2D;
  imageData: ImageData;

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
  }

  protected createElements() {
    const { canvas, context } = createCanvas(this.width, this.height);

    this.canvas = canvas;
    this.context = context;
  }

  protected flip(permanent: boolean) {
    if (!permanent) this.context.save();
    this.context.translate(this.width, 0);
    this.context.scale(-1, 1);
    if (!permanent) this.context.restore();
  }

  protected clear() {
    this.context.clearRect(0, 0, this.width, this.height);
  }
}
