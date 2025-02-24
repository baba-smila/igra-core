import { DefaultDimensions } from '@core/types/index.js';
import { d } from '@core/defaults.js';

export type VideoResourceSource = 'camera' | 'file';
export const VideoResourceSource: VideoResourceSource[] = ['camera', 'file'];

export type VideoResourceOptions = {
  enable?: boolean;
  source?: VideoResourceSource;
  device?: number;
  file?: string;
  sourceOptions?: VideoSourceOptions;
};

export type VideoSourceOptions = {
  width?: number;
  height?: number;
  fps?: number;
  aspectRatio?: number;
  backgroundBlur?: boolean;
  facingMode?: 'user' | 'environment' | 'left' | 'right';
  resizeMode?: 'none' | 'crop-and-scale';
};

export const VideoSourceOptions: VideoSourceOptions = {
  ...DefaultDimensions,
  fps: 30,
  aspectRatio: null,
  backgroundBlur: false,
  facingMode: 'user',
  resizeMode: 'none',
};

export const VideoResourceOptions: VideoResourceOptions = {
  enable: true,
  source: 'camera',
  device: 0,
  file: '',
  sourceOptions: d(VideoSourceOptions),
};
