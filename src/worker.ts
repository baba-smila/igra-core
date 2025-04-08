export function createScriptWorker(script: string): Worker;
export function createScriptWorker<TMessage = any>(
  script: (event: MessageEvent<TMessage>) => void,
): Worker;
export function createScriptWorker<TMessage = any>(
  arg: string | ((event: MessageEvent<TMessage>) => void),
) {
  let scriptStr: string;
  if (typeof arg == 'string') scriptStr = arg;
  else scriptStr = arg.toString();

  const blobURL = URL.createObjectURL(
    new Blob(['self.onmessage = ', scriptStr], {
      type: 'application/javascript',
    }),
  );

  return new Worker(blobURL);
}

export function createRenderWorker(
  canvas: OffscreenCanvas,
  render: (
    context: OffscreenCanvasRenderingContext2D,
    canvas: OffscreenCanvas,
  ) => void,
) {
  const script = `
  (event) => {
    const canvas = event.data;
    const context = canvas.getContext('2d');

    (${render.toString()})(context, canvas);
  }`;

  const worker = createScriptWorker(script);

  const promise = new Promise<OffscreenCanvas>((resolve) => {
    worker.onmessage = (event: MessageEvent<OffscreenCanvas>) => {
      resolve(event.data);
    };
  });

  worker.postMessage(canvas, [canvas]);

  return promise;
}
