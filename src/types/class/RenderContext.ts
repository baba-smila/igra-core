/** @preserve @no-export */

import p5 from 'p5';
import { ImageType } from '@igrajs/core/types/ImageType.js';
import { RGBA } from '@igrajs/core/art/style/index.js';
import {
  Canvas,
  CanvasContext,
  GLRenderingContext,
} from '@igrajs/core/types/Canvas.js';
import { downloadFile } from '@igrajs/core/misc.js';
import { merge } from '@igrajs/core/merge.js';
import * as Three from 'three';
import * as Pixi from 'pixi.js';
import * as Tone from 'tone';
import { THREE, PIXI, TONE } from '@igrajs/core/runtime/types/SketchLibs.js';

export type RenderContextOptions = {
  p5?: p5;
};

export type CreateRenderContextOptions = RenderContextOptions & {
  willReadFrequently?: boolean;
  gl?: boolean;
};

export class RenderContext<TCanvas extends Canvas = Canvas>
  implements RenderContext<TCanvas>
{
  constructor(
    public canvas: TCanvas,
    public ctx: CanvasContext,
    public options?: RenderContextOptions,
  ) {
    if (
      ctx instanceof CanvasRenderingContext2D ||
      ctx instanceof OffscreenCanvasRenderingContext2D
    ) {
      this.d2 = ctx as any;
      this.p5 = options?.p5;
    } else {
      this.gl = ctx;
    }
  }

  d2?: CanvasRenderingContext2D;
  gl?: GLRenderingContext;
  p5?: p5;
  pixi?: Pixi.Renderer;
  three?: Three.WebGLRenderer;
  tone?: Tone.Context;

  async toDataURL?(type?: ImageType, quality?: any) {
    const blob = await this.toBlob(type, quality);
    const reader = new FileReader();

    reader.readAsDataURL(blob);

    return reader.result as string;
  }

  toBlob?(type?: ImageType, quality?: any) {
    return new Promise<Blob>((resolve) => {
      const canvas = this.canvas as any;

      if (canvas instanceof HTMLCanvasElement) {
        canvas.toBlob(resolve, `image/${type}`, quality);
      } else if (canvas instanceof OffscreenCanvas) {
        canvas.convertToBlob({ type: `image/${type}`, quality }).then(resolve);
      }
    });
  }

  async downloadAsImage?(type?: ImageType, quality?: any, filename?: string) {
    const blob = await this.toBlob(type, quality);

    downloadFile(filename, blob, type);
  }

  setBackground?(rgba: RGBA) {
    if (this.d2) {
      this.d2.fillStyle = rgba.string;
      this.d2.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else if (this.gl) {
      this.gl.clearColor(rgba.r, rgba.g, rgba.b, rgba.a);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    }
  }

  async attachThree?(lib?: THREE) {
    this.three?.dispose();

    lib ??= Three;

    if (!this.gl) throw new Error('Render context must be WebGL');

    const renderer = new lib.WebGLRenderer({
      context: this.gl,
    });

    renderer.setSize(this.width, this.height);

    this.three = renderer;

    return renderer;
  }

  async attachPixi?(lib: PIXI, renderContext?: RenderContext) {
    this.pixi?.destroy({
      removeView: false,
    });
    renderContext ??= this;
    lib ??= Pixi;

    lib.Ticker.system.stop();
    lib.Ticker.shared.stop();
    lib.Ticker.system.autoStart = lib.Ticker.shared.autoStart = false;

    if (!this.gl) throw new Error('Render context must be WebGL');

    const renderer = await lib.autoDetectRenderer({
      canvas: this.canvas,
      width: this.width,
      height: this.height,
    });

    this.pixi = renderer;

    return renderer;
  }

  async attachTone?(lib: TONE, renderContext?: RenderContext) {
    await this.tone?.close();
    this.tone?.dispose();
    renderContext ??= this;
    lib ??= Tone;

    await this.tone?.close();
    this.tone?.dispose();

    const context = new lib.Context();
    lib.setContext(context);
    this.tone = context;

    return context;
  }

  get width() {
    return this.canvas.width;
  }

  get height() {
    return this.canvas.height;
  }

  static createOffscreen?(
    width: number,
    height: number,
    options?: CreateRenderContextOptions,
  ) {
    options = merge(
      {
        willReadFrequently: true,
        gl: false,
      },
      options,
    );
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext(options?.gl ? 'webgl' : '2d', {
      willReadFrequently: !!options?.willReadFrequently,
      stencil: true,
    });

    let pGraphics = options?.p5?.createGraphics(
      width,
      height,
      context.canvas as any,
    );

    return new RenderContext<OffscreenCanvas>(canvas, context as any, {
      p5: pGraphics,
      ...(options || {}),
    });
  }
}
