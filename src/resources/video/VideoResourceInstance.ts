import { promisedDomEvent } from '@igrajs/core/dom.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
import { VideoResource } from './VideoResource.js';
import { VideoResourceOptions } from './VideoResource.types.js';
import '@igrajs/core/extensions/index.js';
import { RenderContext } from '@igrajs/core/types/class/RenderContext.js';
import { EventEmitter } from 'eventemitter3';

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

    // let { mirror: invert, source } = this.options;
    // options.captureFrame =
    //   source == 'camera'
    //     ? defaultTrue(options.captureFrame)
    //     : options.captureFrame;
    // options.mirror = options.captureFrame
    //   ? source == 'camera'
    //     ? defaultTrue(invert)
    //     : invert
    //   : false;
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
  currentFrame: OffscreenCanvas;
  private _currentFrameContext: CanvasRenderingContext2D;
  private _eventEmitter = new EventEmitter();

  dispose() {
    this.element.srcObject = null;
    this.element.src = '';
    this.element.remove();
  }

  onFrame(
    callback: (data: {
      now: DOMHighResTimeStamp;
      metadata: VideoFrameCallbackMetadata;
    }) => void,
  ) {
    this._eventEmitter.on('frame', callback);
  }

  onStart(callback: () => void) {
    this._eventEmitter.on('start', callback);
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
      if (this.options.captureFrame)
        this.createCanvasElement(this.width, this.height);
    } else {
      // If it's a file, we need to create the video element and wait for the metadata to be loaded
      // The fps will be calculated using the requestVideoFrameCallback

      // Create the video element, without any dimensions
      // We will get the dimensions from the video element
      this.createVideoElement();

      // Wait for the metadata to be loaded
      await promisedDomEvent(this.element, 'loadedmetadata');

      // Actual video dimensions
      this.width = this.element.videoWidth;
      this.height = this.element.videoHeight;

      this.duration = this.element.duration / (this.options.playbackRate ?? 1);

      // Now that we have the dimensions, we can create the canvas element
      if (this.options.captureFrame)
        this.createCanvasElement(this.width, this.height);
    }

    // Start capturing the video frames
    this.element.requestVideoFrameCallback(this.onVideoFrame);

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
  }

  private _fpsStart = performance.now();
  private _fpsCount = 0;
  private onVideoFrame = async (
    now: DOMHighResTimeStamp,
    metadata: VideoFrameCallbackMetadata,
  ) => {
    if (metadata.mediaTime == 0) this._eventEmitter.emit('start');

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
    if (this.options.captureFrame) await this.renderCurrentFrame();

    // Trigger the onFrame event
    if (this.options.triggerOnFrame)
      this._eventEmitter.emit('frame', { now, metadata });

    // Call the next video frame callback until we have the fps or if we are capturing frames
    if (!this.fps || this.options.captureFrame || this.options.triggerOnFrame)
      this.element.requestVideoFrameCallback(this.onVideoFrame);
  };

  private _mirror: {
    canvas: OffscreenCanvas;
    d2: CanvasRenderingContext2D;
    worker?: () => Promise<ImageData>;
  };
  private async renderCurrentFrame() {
    if (this.options.mirror) {
      this._mirror.d2.drawImage(this.element, 0, 0);

      this._currentFrameContext.putImageData(await this._mirror.worker(), 0, 0);
    } else {
      this._currentFrameContext?.drawImage(this.element, 0, 0);
    }
  }

  private createCanvasElement(width: number, height: number) {
    const { canvas, d2 } = RenderContext.createOffscreen(width, height, {
      willReadFrequently: true,
    });

    if (this.options.mirror) {
      this._mirror = RenderContext.createOffscreen(width, height, {
        willReadFrequently: true,
      }) as any;
      this._mirror.worker = this._mirror.canvas.worker('mirror', false);
    }

    this.currentFrame = canvas;
    this._currentFrameContext = d2;
  }
}
