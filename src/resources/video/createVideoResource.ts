import { tryThenOnBodyClick } from '../../dom.js';
import { VideoResourceOptions } from './types.js';
import { Camera } from '@core/resources/video/index.js';

// TODO: Video resource file support
export async function createVideoResource(options: VideoResourceOptions) {
  if (!options.enable) return null;

  switch (options.source) {
    case 'camera':
      return await tryThenOnBodyClick(
        async () => await createCameraVideo(options),
      );
    // case 'file':
    //   return await tryThenOnBodyClick(
    //     async () =>
    //       await createFileVideo(this.options.file, options),
    //   );
  }
}

export async function createCameraVideo(options: VideoResourceOptions) {
  const camera = new Camera(options);

  await camera.init();

  return camera;
}

// export async function createFileVideo(
//   url: string,
//   options: VideoResourceOptions,
// ): Promise<Video> {
//   const video = new HTMLVideoElement();
//   video.src = url;

//   video.loop = true;
//   video.volume = 1;
//   video.muted = false;

//   await video.play();

//   return {
//     video: stream.stream,
//     dispose: () => {
//       video.src = '';
//       video.remove();
//     },
//   } as VideoResource;
// }
