import { ResourceOptions } from '../types/ResourceOptions.js';
import { d } from '@igrajs/core/defaults.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';

export type ImageResourceSource = 'camera' | 'file';
export const ImageResourceSource: ImageResourceSource[] = ['camera', 'file'];

export type ImageResourceOptions = ResourceOptions & {
  enable?: boolean;
  url?: string;
};

export const ImageResourceOptions: ImageResourceOptions = {
  ...d(ResourceOptions),
  enable: true,
  url: '',
};

export const ImageResourceOptionsPaths: SketchPaths<ImageResourceOptions> =
  {
    breaking: '*',
    bindings: {
      url: {},
    },
  };
