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
import { CanvasWebGL2DRenderingContext } from '@igrajs/core/d2gl/CanvasWebGLRenderingContext.js';

export type RenderContextOptions = {
  p5?: p5;
  d2gl?: boolean;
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
      this.p = options?.p5;
    } else {
      this.gl = ctx;
      this.isGL = true;
      if (options?.d2gl) this.d2 = new CanvasWebGL2DRenderingContext(canvas);
    }
  }

  d2?: CanvasRenderingContext2D;
  gl?: GLRenderingContext;
  isGL?: boolean;
  p?: p5;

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

  get width() {
    return this.canvas.width;
  }

  get height() {
    return this.canvas.height;
  }

  static createOffscreen?(
    width: number,
    height: number,
    options: CreateRenderContextOptions = {
      willReadFrequently: false,
      gl: false,
    },
  ) {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext(options?.gl ? 'webgl' : '2d', {
      willReadFrequently: !!options?.willReadFrequently,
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
