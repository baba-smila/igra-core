/** @preserve @no-export */

import p5 from 'p5';
import { ImageType } from '@core/types/ImageType.js';
import { invokeSaveAsDialog } from 'recordrtc';
import { RGBA } from '@core/art/style/index.js';
import {
  Canvas,
  CanvasContext,
  Context2D,
  ContextGL,
} from '@core/types/Canvas.js';
import { defaults } from '@core/defaults.js';

export type CreateRenderContextOptions = {
  p5?: p5;
  willReadFrequently?: boolean;
  gl?: boolean;
};

export class RenderContext<TCanvas extends Canvas = Canvas>
  implements RenderContext<TCanvas>
{
  constructor(
    canvas: TCanvas,
    public ctx: CanvasContext,
    p5?: p5,
  ) {
    if (
      ctx instanceof CanvasRenderingContext2D ||
      ctx instanceof OffscreenCanvasRenderingContext2D
    )
      this.d2 = ctx as any;
    else this.gl = ctx;
    this.canvas = canvas;
    this.p = p5;
  }

  d2?: Context2D<TCanvas>;
  gl?: ContextGL;
  p?: p5;
  canvas: TCanvas;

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

    invokeSaveAsDialog(blob, filename);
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
      p5: null,
    },
  ) {
    const { gl, willReadFrequently, p5 } = defaults(options, {
      willReadFrequently: false,
      gl: false,
    });

    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext(gl ? 'webgl' : '2d', {
      willReadFrequently,
    });

    let p = p5?.createGraphics(width, height, context.canvas as any);

    return new RenderContext<OffscreenCanvas>(canvas, context as any, p);
  }
}
