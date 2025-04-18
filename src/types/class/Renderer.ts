import { UpdatableOptions } from './Updatable.js';
import { VideoResourceInstance } from '@igrajs/core/resources/index.js';
import { Disposable } from '@igrajs/core/types/index.js';
import { RenderContext } from './RenderContext.js';

export type RendererOptions = UpdatableOptions & {
  enable?: boolean;
  render?: boolean;
  fps?: number;
};

export const RendererOptions: RendererOptions = {
  ...UpdatableOptions,
  enable: false,
  render: true,
  fps: 24,
};

export abstract class Renderer implements Disposable {
  constructor(options: RendererOptions, resource: VideoResourceInstance) {
    this.options = options;
    this.video = resource;
    this.width = resource.width;
    this.height = resource.height;
  }

  declare options: RendererOptions;
  video: VideoResourceInstance;
  width: number;
  height: number;
  context: RenderContext<OffscreenCanvas>;
  canvas: OffscreenCanvas;

  async dispose() {
    clearInterval(this._interval);
  }

  async init() {
    this.createElements();

    return this;
  }

  private _interval: any;
  protected startInterval() {
    this._interval = setInterval(() => {
      this.internalRender();
    }, 1000 / this.options.fps);
  }

  abstract render(): Promise<void>;
  protected async internalRender(): Promise<void> {
    if (!this.options.enable) return;

    this.render();
  }

  protected createElements() {
    this.context = RenderContext.createOffscreen(this.width, this.height);
    this.canvas = this.context.canvas;
  }

  protected clear() {
    this.context.d2.clearRect(0, 0, this.width, this.height);
  }
}
