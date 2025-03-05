import { DEFAULT_DIMENSIONS_STR, DimensionsString } from '@core/types/index.js';
import { ResourceInstance } from '../types/Resource.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { d } from '@core/defaults.js';

export type VideoResourceSource = 'camera' | 'file';
export const VideoResourceSource: VideoResourceSource[] = ['camera', 'file'];

export type VideoResourceOptions = {
  enable?: boolean;
  source?: VideoResourceSource;
  device?: number;
  resolution?: DimensionsString;
  file?: string;
  fps?: number;
  facingMode?: 'user' | 'environment' | 'left' | 'right';
  // aspectRatio?: number;
  // backgroundBlur?: boolean;
  // resizeMode?: 'none' | 'crop-and-scale';
};

export const VideoResourceOptions: VideoResourceOptions = {
  ...d(ResourceOptions),
  enable: true,
  source: 'camera',
  device: 0,
  resolution: DEFAULT_DIMENSIONS_STR,
  file: '',
  fps: 30,
  facingMode: 'user',
  // aspectRatio: null,
  // backgroundBlur: false,
  // resizeMode: 'none',
};

export type VideoInfo = {
  width: number;
  height: number;
  fps: number;
};

export type VideoResourceInstance = ResourceInstance &
  VideoInfo & {
    element?: HTMLVideoElement;
  };
