import { getDevice, getDevices } from '../../device.js';
import { Resource } from '../types/Resource.js';
import {
  VideoResourceOptions,
  VideoResourceOptionsBindings,
} from './VideoResource.types.js';
import '@core/global.js';
import { filterObjects } from '@core/object.js';
import { VideoResourceInstance } from './VideoResourceInstance.js';
import { SketchPathOptions } from '@core/types/sketch/SketchPathOptions.js';

export class VideoResource extends Resource<
  VideoResourceInstance,
  VideoResourceOptions
> {
  name = 'video';
  type = VideoResource;

  defaults = VideoResourceOptions;

  paths?: SketchPathOptions<VideoResourceOptions> = {
    bindings: VideoResourceOptionsBindings,
  };

  // UI: Implement dynamic bindings according to chosen options
  async init() {
    const { device } = this.options;
    const devices = await getDevices('video');
    const dev = await getDevice('video', device);

    this.options.device = devices.findIndex(
      (device) => device.deviceId === dev.deviceId,
    );

    this.paths.bindings.device.options = devices.toObject(
      (device) => device.label,
      (_, index) => index,
    );

    if (ASSETS.video) {
      this.paths.bindings.url = {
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
    const instance = new VideoResourceInstance(options.url, options);

    await instance.init();

    return instance;
  }
}
