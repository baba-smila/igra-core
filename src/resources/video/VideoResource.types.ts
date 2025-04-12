import { DimensionsString } from '@core/types/index.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { d } from '@core/defaults.js';
import { SketchPaneBindings } from '@core/sketchpane/SketchPane.options.js';
import { SketchPathOptions } from '@core/types/sketch/SketchPathOptions.js';

export type VideoResourceSource = 'camera' | 'file';
export const VideoResourceSource: VideoResourceSource[] = ['camera', 'file'];

export type VideoResourceOptions = ResourceOptions & {
  enable?: boolean;
  source?: VideoResourceSource;
  captureFrame?: boolean;
  // Camera related
  device?: number | string;
  resolution?: DimensionsString;
  fps?: number;
  mirror?: boolean;
  // File related
  url?: string;
  loop?: boolean;
  volume?: number;
  mute?: boolean;
  playbackRate?: number;
};

export const VideoResourceOptions: VideoResourceOptions = {
  ...d(ResourceOptions),
  enable: true,
  source: 'camera',
  device: 0,
  resolution: '320x240',
  url: '',
  loop: true,
  volume: 100,
  mute: false,
  fps: 0,
  playbackRate: 1,
};

export const VideoResourceOptionsPaths: SketchPathOptions<VideoResourceOptions> =
  {
    live: false,
    bindings: {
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
      volume: {
        step: 1,
        max: 100,
        min: 0,
      },
      source: {
        options: VideoResourceSource.toObject(),
      },
    },
  };
