import { VideoInfo } from './Video.types.js';

export async function initVideo(
  video: HTMLVideoElement,
  mediaStream: MediaStream,
) {
  return new Promise<VideoInfo>((resolve) => {
    video.addEventListener(
      'loadedmetadata',
      () => {
        video.width = video.videoWidth;
        video.height = video.videoHeight;

        resolve({
          width: video.videoWidth,
          height: video.videoHeight,
          fps: mediaStream.getVideoTracks()[0].getSettings().frameRate,
        });
      },
      { once: true },
    );
    video.srcObject = mediaStream;
  });
}
