/** @preserve @no-export */

import p5 from 'p5';
import { ImageType } from '@core/types/ImageType.js';
import { invokeSaveAsDialog } from 'recordrtc';
import { RGBA } from '@core/art/style/index.js';

export interface IRenderContext<
  TCanvas extends HTMLCanvasElement | OffscreenCanvas =
    | HTMLCanvasElement
    | OffscreenCanvas,
> {
  d2?: CanvasRenderingContext2D;
  gl?: WebGLRenderingContext;
  p?: p5;
  canvas?: TCanvas;
}

export class RenderContext<
  TCanvas extends HTMLCanvasElement | OffscreenCanvas =
    | HTMLCanvasElement
    | OffscreenCanvas,
> implements IRenderContext<TCanvas>
{
  constructor(
    canvas: TCanvas,
    context:
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | WebGLRenderingContext
      | WebGL2RenderingContext,
    p5?: p5,
  ) {
    if (
      context instanceof CanvasRenderingContext2D ||
      context instanceof OffscreenCanvasRenderingContext2D
    )
      this.d2 = context as any;
    else this.gl = context;
    this.canvas = canvas;
    this.p = p5;
  }

  d2?: CanvasRenderingContext2D;
  gl?: WebGLRenderingContext;
  p?: p5;
  canvas?: TCanvas;

  async toDataURL(type?: ImageType, quality?: any) {
    const blob = await this.toBlob(type, quality);
    const reader = new FileReader();

    reader.readAsDataURL(blob);

    return reader.result as string;
  }

  toBlob(type?: ImageType, quality?: any) {
    return new Promise<Blob>((resolve) => {
      if (this.canvas instanceof HTMLCanvasElement) {
        this.canvas.toBlob(resolve, `image/${type}`, quality);
      } else if (this.canvas instanceof OffscreenCanvas) {
        this.canvas
          .convertToBlob({ type: `image/${type}`, quality })
          .then(resolve);
      }
    });
  }

  async downloadAsImage(type?: ImageType, quality?: any, filename?: string) {
    const blob = await this.toBlob(type, quality);

    invokeSaveAsDialog(blob, filename);
  }

  setBackground(rgba: RGBA) {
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
}
