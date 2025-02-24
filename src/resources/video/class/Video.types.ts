import { IDisposable } from '@core/types/interfaces/index.js';
// import { VideoCapture } from 'opencv4nodejs';

export type VideoInfo = {
  width: number;
  height: number;
  fps: number;
};

export type VideoSource = VideoInfo & IDisposable;

export type HTMLVideoSource = VideoSource & {
  video?: HTMLVideoElement;
  mediaStream?: MediaStream;
};

// export type CVVideoSource = VideoSource & {
//   videoCapture: VideoCapture;
// };

export type GenericImageData = {
  colorSpace: PredefinedColorSpace;
  data: Uint8ClampedArray;
  width: number;
  height: number;
};

export type VideoImage = ImageData | HTMLVideoElement | GenericImageData;
