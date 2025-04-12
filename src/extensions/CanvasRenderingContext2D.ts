export interface CanvasRenderingContext2DExtensions {
  worker(
    width: number,
    height: number,
    action: string,
    writeBack?: boolean,
  ): () => Promise<ImageData>;
}

declare global {
  interface CanvasRenderingContext2D
    extends CanvasRenderingContext2DExtensions {}

  interface OffscreenCanvasRenderingContext2D
    extends CanvasRenderingContext2DExtensions {}
}

if (typeof CanvasRenderingContext2D !== 'undefined') {
  const Regular = CanvasRenderingContext2D.prototype;
  const Offscreen = OffscreenCanvasRenderingContext2D.prototype;

  Regular.worker = Offscreen.worker = function (
    this: CanvasRenderingContext2D,
    width: number,
    height: number,
    action: string,
    writeBack: boolean = true,
  ) {
    const imageData = this.getImageData(0, 0, width, height);
    const bufferSize = imageData.data.length;
    const sharedBuffer = new SharedArrayBuffer(bufferSize);

    // Copy image data into shared buffer
    const sharedArray = new Uint8ClampedArray(sharedBuffer);

    // Create worker
    const worker = new Worker(`/_igra/workers/${action}.js`);

    return () => {
      const imageData = this.getImageData(0, 0, width, height);
      sharedArray.set(imageData.data);

      worker.postMessage({ buffer: sharedBuffer, width, height });

      return new Promise<ImageData>((resolve) => {
        // When worker is done, put image back to canvas
        worker.onmessage = () => {
          const localCopy = new Uint8ClampedArray(sharedArray); // creates a copy
          const imageData = new ImageData(localCopy, width, height);
          if (writeBack) this.putImageData(imageData, 0, 0);

          resolve(imageData);
        };
      });
    };
  };
}
