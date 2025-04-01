import { DimensionsString, SketchPaneBindings } from '@core/types/index.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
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
  // facingMode?: 'user' | 'environment' | 'left' | 'right';
  // aspectRatio?: number;
  // backgroundBlur?: boolean;
  // resizeMode?: 'none' | 'crop-and-scale';
};

export const VideoResourceOptions: VideoResourceOptions = {
  ...d(ResourceOptions),
  enable: true,
  source: 'camera',
  device: 0,
  resolution: '640x480',
  file: '',
  fps: 0,
  // facingMode: 'user',
  // aspectRatio: null,
  // backgroundBlur: false,
  // resizeMode: 'none',
};

export const VideoResourceOptionsBindings: SketchPaneBindings<VideoResourceOptions> =
  {
    device: {
      options: null,
    },
    resolution: {
      options: [
        '320x240',
        '640x480',
        '1280x720 (HD)',
        '1920x1080 (FHD)',
        '2560x1440 (QHD)',
        '4096x2160 (4k)',
        '7680x4320 (8K)',
      ].toObject(),
    },
    // facingMode: {
    //   options: ['user', 'environment', 'left', 'right'].toObject(),
    // },
    source: {
      options: VideoResourceSource.toObject(),
    },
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
