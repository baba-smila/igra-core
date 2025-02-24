import { ResourceOptions } from '@core/resources/types/Resource.js';
import { DefaultDimensions } from '../../../types/index.js';
import { VideoSourceOptions } from '../types.js';
import { d } from '@core/defaults.js';

export type VideoOptions = ResourceOptions & VideoSourceOptions;

export const VideoOptions: VideoOptions = {
  ...d(VideoSourceOptions),
  ...DefaultDimensions,
  enable: true,
  fps: 30,
};
