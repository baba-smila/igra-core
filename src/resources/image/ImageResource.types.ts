import { ResourceInstance } from '../types/ResourceInstance.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { d } from '@core/defaults.js';
import { ImageResource } from './ImageResource.js';
import { SketchPathOptions } from '@core/types/sketch/SketchPathOptions.js';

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

export const ImageResourceOptionsPaths: SketchPathOptions<ImageResourceOptions> =
  {
    bindings: {
      url: {},
    },
  };
