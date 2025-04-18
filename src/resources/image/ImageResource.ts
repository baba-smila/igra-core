import { Resource } from '../types/Resource.js';
import {
  ImageResourceOptions,
  ImageResourceOptionsPaths,
} from './ImageResource.types.js';
import '@igrajs/core/global.js';
import { filterObjects } from '@igrajs/core/object.js';
import { ImageResourceInstance } from './ImageResourceInstance.js';

export class ImageResource extends Resource<
  ImageResourceInstance,
  ImageResourceOptions
> {
  name = 'image';
  type = ImageResource;
  defaults = ImageResourceOptions;
  paths = ImageResourceOptionsPaths;

  // UI: Implement dynamic bindings according to chosen options
  async init() {
    if (ASSETS.image) {
      this.paths.bindings.url = {
        options: filterObjects(ASSETS.image),
      };
    }
  }

  async createInstance() {
    const { url } = this.options;

    // Fetch the image from the src and determine the width and height
    const image = await this.fetchImage(url);

    return {
      type: ImageResource,
      element: image,
      width: image.width,
      height: image.height,
      options: this.options,
    } as ImageResourceInstance;
  }

  fetchImage(src: string) {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
    });
  }
}
