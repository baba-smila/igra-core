import { getDevice, getDevices } from '../../device.js';
import { Resource } from '../types/Resource.js';
import {
  VideoInfo,
  VideoResourceInstance,
  VideoResourceOptions,
  VideoResourceOptionsBindings,
} from './types.js';
import { AnyPath } from '@core/types/utils.js';
import '@core/global.js';
import { filterObjects } from '@core/object.js';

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
  async initialize() {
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
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        ...options,
        deviceId: device.deviceId,
        width: parseInt(width),
        height: parseInt(height),
        frameRate: options.fps || undefined,
      },
    });

    const video = document.createElement('video');

    this.setVideoAttributes(video);

    const info = await this.getVideoInfo(video, stream);

    return {
      type: VideoResource,
      element: video,
      ...info,
      dispose: () => {},
    } as VideoResourceInstance;
  }

  async createFileInstance(options: VideoResourceOptions) {
    // Create video element from file
    const video = this.createVideoElement(options);

    video.src = options.file;

    this.setVideoAttributes(video);

    const info = await this.getVideoInfo(video);

    return {
      type: VideoResource,
      element: video,
      ...info,
      dispose: () => {
        video.src = '';
        video.remove();
      },
    } as VideoResourceInstance;
  }

  private createVideoElement(options: VideoResourceOptions) {
    const video = document.createElement('video');

    const [width, height] = options.resolution.split('x');

    video.width = parseInt(width);
    video.height = parseInt(height);

    return video;
  }

  private setVideoAttributes(video: HTMLVideoElement) {
    video.preload = 'metadata';
    video.controls = true;
    video.autoplay = true;
  }

  async getVideoInfo(video: HTMLVideoElement, mediaStream?: MediaStream) {
    return new Promise<VideoInfo>((resolve) => {
      video.addEventListener(
        'loadedmetadata',
        () => {
          video.width = video.videoWidth;
          video.height = video.videoHeight;

          resolve({
            width: video.videoWidth,
            height: video.videoHeight,
            fps: mediaStream.getVideoTracks()[0].getSettings().frameRate,
          });
        },
        { once: true },
      );

      if (mediaStream) video.srcObject = mediaStream;
    });
  }
}
