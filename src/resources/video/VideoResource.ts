import { getDevice, getDevices } from '../../device.js';
import { Resource } from '../types/Resource.js';
import {
  VideoResourceOptions,
  VideoResourceOptionsBindings,
} from './VideoResource.types.js';
import { AnyPath } from '@core/types/utils.js';
import '@core/global.js';
import { filterObjects } from '@core/object.js';
import { VideoResourceInstance } from './VideoResourceInstance.js';

export class VideoResource
  implements Resource<VideoResourceInstance, VideoResourceOptions>
{
  name = 'video';
  type = VideoResource;

  options: VideoResourceOptions;
  defaults = VideoResourceOptions;
  bindings = VideoResourceOptionsBindings;
  breaking?: AnyPath<VideoResourceOptions>[];

  // UI: Implement dynamic bindings according to chosen options
  async init() {
    const devices = await getDevices('video');

    this.options.device = Math.min(devices.length - 1, this.options.device);

    this.bindings.device.options = devices.toObject(
      (device) => device.label,
      (_, index) => index,
    );

    if (ASSETS.video) {
      this.bindings.file = {
        options: filterObjects(ASSETS.video),
      };
    }
  }

  async createInstance() {
    switch (this.options.source) {
      case 'camera':
        return await this.createCameraInstance(this.options);
      case 'file':
        return await this.createFileInstance(this.options);
    }
  }
  async createCameraInstance(options: VideoResourceOptions) {
    const device = await getDevice('video', options.device);

    const [width, height] = options.resolution.split(' ')[0].split('x');
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        ...options,
        deviceId: device.deviceId,
        width: parseInt(width),
        height: parseInt(height),
        frameRate: options.fps || undefined,
      },
    });

    const instance = new VideoResourceInstance(mediaStream, options);

    await instance.init();

    return instance;
  }

  async createFileInstance(options: VideoResourceOptions) {
    const instance = new VideoResourceInstance(options.file, options);

    await instance.init();

    return instance;
  }
}
