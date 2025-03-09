import { getDevice, getDevices } from '../../device.js';
import { tryThenOnBodyClick } from '../../dom.js';
import { Resource } from '../types/Resource.js';
import {
  VideoInfo,
  VideoResourceInstance,
  VideoResourceOptions,
  VideoResourceSource,
} from './types.js';
import { SketchPaneBindings } from '@core/types/sketch/SketchPaneOptions.js';
import { AnyPath, Path } from '@core/types/utils.js';

export class VideoResource
  implements Resource<VideoResourceInstance, VideoResourceOptions>
{
  type = 'video';
  name: string;
  defaults = VideoResourceOptions;
  // TODO: Implement video bindings
  bindings?: SketchPaneBindings<VideoResourceOptions> = {
    device: {
      options: null,
    },
    resolution: {
      options: {
        '320x240': '320x240',
        '640x480': '640x480',
        '1280x720': '1280x720',
        '1920x1080': '1920x1080',
      },
    },
    facingMode: {
      options: ['user', 'environment', 'left', 'right'].toObject(),
    },
    // resizeMode: {
    //   options: ['none', 'crop-and-scale'].toObject(),
    // },
    source: {
      options: VideoResourceSource.toObject(),
    },
  };
  // TODO: Implement video breaking
    breaking?: AnyPath<VideoResourceOptions>[] = [];

  // TODO: Implement dynamic bindings according to chosen options
  async loadBindings() {
    const devices = await getDevices('video');

    this.bindings.device.options = devices.toObject(
      (device) => device.label,
      (_, index) => index,
    );
  }

  async createInstance(options: VideoResourceOptions) {
    switch (options.source) {
      case 'camera':
        return await this.createCameraInstance(options);
      case 'file':
        return await this.createFileInstance(options);
    }
  }
  async createCameraInstance(options: VideoResourceOptions) {
    const device = await getDevice('video', options.device);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        deviceId: device.deviceId,
        ...options,
      },
    });

    const video = document.createElement('video');

    this.setVideoAttributes(video);

    const info = await this.getVideoInfo(video, stream);

    return {
      type: 'video',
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
      type: 'video',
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
