import { defaults } from '@core/defaults.js';
import { Video } from '../Video.js';
import { getDevice } from '../../../../device.js';
import { initVideo } from '../utils.js';
import { VideoInfo, HTMLVideoSource } from '../Video.types.js';
import { createCanvas } from '@core/dom.js';
import { isServer } from '@core/internal/state.js';
import { CameraOptions } from './Camera.options.js';

export class Camera extends Video {
  constructor(options: CameraOptions) {
    super(defaults(options, CameraOptions));
  }

  declare options: CameraOptions;

  async createVideoSource() {
    // if (isServer) this.source = await this.createCVCameraSource();
    // else this.source = await this.createHTMLCameraSource();
    this.source = await this.createHTMLCameraSource();
  }

  async createHTMLCameraSource() {
    let device = await getDevice('video', this.options.device);

    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: {
        deviceId: device.deviceId,
        ...this.options,
      },
    });

    const video = document.createElement('video');
    video.width = this.width;
    video.height = this.height;
    video.preload = 'metadata';
    video.autoplay = true;

    const info = await initVideo(video, mediaStream);

    this.fps = info.fps;
    this.width = video.width = info.width;
    this.height = video.height = info.height;

    const { context } = createCanvas(info.width, info.height, true);
    const interval = setInterval(() => {
      context.drawImage(video, 0, 0, info.width, info.height);

      const imageData = context.getImageData(0, 0, info.width, info.height);

      this.imageData = imageData;

      this.onFrame.next();
    }, 1000 / info.fps);

    return {
      video,
      mediaStream,
      dispose: () => clearInterval(interval),
      ...info,
    } as HTMLVideoSource;
  }

  // async createCVCameraSource() {
  //   const { fps: frameRate, width, height, device: deviceIndex } = this.options;
  //   const {
  //     CAP_PROP_FPS,
  //     CAP_PROP_FRAME_HEIGHT,
  //     CAP_PROP_FRAME_WIDTH,
  //     CAP_GSTREAMER,
  //     imencode,
  //     VideoCapture,
  //   } = require('opencv4nodejs');

  //   const camera = new VideoCapture(deviceIndex, CAP_GSTREAMER);

  //   camera.set(CAP_PROP_FRAME_WIDTH, width);
  //   camera.set(CAP_PROP_FRAME_HEIGHT, height);
  //   camera.set(CAP_PROP_FPS, frameRate);

  //   const info: VideoInfo = {
  //     width: camera.get(CAP_PROP_FRAME_WIDTH),
  //     height: camera.get(CAP_PROP_FRAME_HEIGHT),
  //     fps: camera.get(CAP_PROP_FPS),
  //   };

  //   const interval = setInterval(() => {
  //     const frame = camera.read();
  //     const buffer = imencode('.jpg', frame);

  //     this.imageData = {
  //       colorSpace: 'srgb',
  //       data: new Uint8ClampedArray(buffer),
  //       width: info.width,
  //       height: info.height,
  //     };

  //     this.onFrame.next();
  //   }, 1000 / info.fps);

  //   return {
  //     videoCapture: camera,
  //     ...info,
  //     dispose: () => clearInterval(interval),
  //   } as CVVideoSource;
  // }
}
