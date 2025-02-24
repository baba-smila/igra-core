import { VideoOptions } from '../Video.options.js';

export type CameraOptions = VideoOptions & {
  device?: number;
};

export const CameraOptions: CameraOptions =  {
  ...VideoOptions,
  device: 0,
};
