import { Resource } from '../types/Resource.js';
import {
  ImageResourceInstance,
  ImageResourceOptions,
} from './ImageResource.types.js';
import { AnyPath } from '@core/types/utils.js';
import '@core/global.js';
import { filterObjects } from '@core/object.js';
import { createOffscreenCanvas } from '@core/dom.js';

export class ImageResource
  implements Resource<ImageResourceInstance, ImageResourceOptions>
{
  name = 'image';
  type = ImageResource;

  options: ImageResourceOptions;
  defaults = ImageResourceOptions;
  bindings = {
    url: {},
  };
  breaking?: AnyPath<ImageResourceOptions>[];

  // UI: Implement dynamic bindings according to chosen options
  async init() {
    if (ASSETS.image) {
      this.bindings.url = {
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
