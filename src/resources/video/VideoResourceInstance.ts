import { createOffscreenCanvas, promisedDomEvent } from '@core/dom.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
import { VideoResource } from './VideoResource.js';
import { VideoResourceOptions } from './VideoResource.types.js';

export class VideoResourceInstance
  implements ResourceInstance<VideoResource, VideoResourceOptions>
{
  constructor(src: string, options: VideoResourceOptions);
  constructor(mediaStream: MediaStream, options: VideoResourceOptions);
  constructor(
    srcOrMediaStream: string | MediaStream,
    public options: VideoResourceOptions,
  ) {
    if (typeof srcOrMediaStream === 'string') this.src = srcOrMediaStream;
    else this.mediaStream = srcOrMediaStream;
  }

  type = VideoResource;
  name?: string;

  element: HTMLVideoElement;
  mediaStream?: MediaStream;
  src?: string;
  width: number;
  height: number;
  fps: number;
  duration?: number;
  // currentFrame: OffscreenCanvas;
  // private _currentFrameContext: CanvasRenderingContext2D;

  dispose() {
    this.element.srcObject = null;
    this.element.src = '';
    this.element.remove();
  }

  async start() {
    await this.element.play();
  }

  async stop() {
    this.element.pause();
    this.element.currentTime = 0;
  }

  async pause() {
    this.element.pause();
  }

  async restart() {
    this.stop();
    await this.start();
  }

  async init() {
    if (this.mediaStream) {
      // If it's a media stream, we have most of our metadata ready for us
      // We can get the width, height and fps from the stream

      this.fps = this.mediaStream?.getVideoTracks()[0].getSettings().frameRate;
      this.width = this.mediaStream.getVideoTracks()[0].getSettings().width;
      this.height = this.mediaStream.getVideoTracks()[0].getSettings().height;

      this.createVideoElement(this.width, this.height);
      // this.createCanvasElement(this.width, this.height);
    } else {
      // If it's a file, we need to create the video element and wait for the metadata to be loaded
      // The fps will be calculated using the requestVideoFrameCallback

      // Create the video element, without any dimensions
      // We will get the dimensions from the video element
      this.createVideoElement();

      // Wait for the metadata to be loaded
      await promisedDomEvent(this.element, 'loadedmetadata');

      const scale = this.options.scale ?? 1;
      // Actual video dimensions
      this.width = this.element.videoWidth * scale;
      this.height = this.element.videoHeight * scale;

      this.duration = this.element.duration / (this.options.playbackRate ?? 1);

      // Now that we have the dimensions, we can create the canvas element
      // this.createCanvasElement(this.width, this.height);
    }

    // Wait for the video to be ready to play
    // We want the resource to be ready
    await promisedDomEvent(this.element, 'canplay');
  }

  private createVideoElement(width?: number, height?: number) {
    this.element = document.createElement('video');

    this.element.preload = 'auto';

    if (width && height) {
      this.element.width = width;
      this.element.height = height;
    }

    if (this.src) {
      this.element.src = this.src;
      this.element.muted = this.options.mute;
      this.element.volume = this.options.volume / 100;
      this.element.loop = this.options.loop;
      this.element.playbackRate = this.options.playbackRate;
    }
    if (this.mediaStream) this.element.srcObject = this.mediaStream;

    this.element.requestVideoFrameCallback(this.onVideoFrame.bind(this));
  }

  private _fpsStart = performance.now();
  private _fpsCount = 0;
  private async onVideoFrame() {
    // FPS Calculation for file videos
    if (!this.fps) {
      this._fpsCount++;
      const elapsedTime = performance.now() - this._fpsStart;

      if (elapsedTime >= 1000) {
        this.fps = this._fpsCount;
        delete this._fpsCount;
        delete this._fpsStart;
      }
    }

    // Draw the video frame to the current frame canvas
    // this._currentFrameContext.drawImage(
    //   this.element,
    //   0,
    //   0,
    //   this.currentFrame.width,
    //   this.currentFrame.height,
    // );

    // Call the next video frame callback
    this.element.requestVideoFrameCallback(this.onVideoFrame.bind(this));
  }

  // private createCanvasElement(width: number, height: number) {
  //   const { canvas, d2 } = createOffscreenCanvas<OffscreenCanvas>(
  //     width,
  //     height,
  //     {
  //       willReadFrequently: true,
  //     },
  //   );

  //   this.currentFrame = canvas;
  //   this._currentFrameContext = d2;
  // }
}
