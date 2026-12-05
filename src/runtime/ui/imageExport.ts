import { Color } from '@igrajs/core/art/style/index.js';
import type { ColorParam } from '@igrajs/core/art/style/index.js';
import type { ImageType } from '@igrajs/core/types/ImageType.js';

export async function encodeImage(
  canvas: HTMLCanvasElement,
  type: ImageType,
  quality: number,
  background: ColorParam | undefined,
  requestBackground: () => string | null | Promise<string | null>,
): Promise<Blob | undefined> {
  let source = canvas;
  if (type === 'jpeg') {
    const color = background ? Color.resolve(background) : null;
    let fill = color?.a === 1 ? color.string : undefined;
    if (!fill) {
      fill = (await requestBackground()) ?? undefined;
      if (!fill) return undefined;
      const fallback = Color.resolve(fill);
      if (!fallback || fallback.a !== 1) throw new Error('JPEG background must be an opaque color');
      fill = fallback.string;
    }
    source = document.createElement('canvas');
    source.width = canvas.width;
    source.height = canvas.height;
    const context = source.getContext('2d');
    if (!context) throw new Error('Unable to create JPEG background canvas');
    context.fillStyle = fill;
    context.fillRect(0, 0, source.width, source.height);
    context.drawImage(canvas, 0, 0);
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    source.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('The browser could not encode this image'));
      },
      `image/${type}`,
      quality,
    );
  });
  if (blob.type !== `image/${type}`)
    throw new Error(`The browser does not support ${type.toUpperCase()} export`);
  return blob;
}
