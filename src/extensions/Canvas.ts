declare global {
  interface HTMLCanvasElement {
    worker(action: string, writeBack?: boolean): () => Promise<ImageData>;
  }

  interface OffscreenCanvas extends HTMLCanvasElement {}
}

if (typeof HTMLCanvasElement !== 'undefined') {
  const HTML = HTMLCanvasElement.prototype;
  const Offscreen = OffscreenCanvas.prototype;

  HTML.worker = Offscreen.worker = function (
    this: HTMLCanvasElement,
    action: string,
    writeBack?: boolean,
  ) {
    const width = this.width;
    const height = this.height;
    const context = this.getContext('2d');

    return context.worker(width, height, action, writeBack);
  };
}
