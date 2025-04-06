import { DimensionsString, SketchPaneBindings } from '@core/types/index.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { d } from '@core/defaults.js';
import { ImageResource } from './ImageResource.js';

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

export type ImageResourceInstance = ResourceInstance<
  ImageResource,
  ImageResourceOptions
> & {
  element: HTMLImageElement;
  width: number;
  height: number;
};
