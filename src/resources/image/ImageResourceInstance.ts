import { ResourceInstance } from '../types/ResourceInstance.js';
import { ImageResource } from './ImageResource.js';
import { ImageResourceOptions } from './ImageResource.types.js';

export type ImageResourceInstance = ResourceInstance<
  ImageResource,
  ImageResourceOptions
> & {
  element: HTMLImageElement;
  width: number;
  height: number;
};
