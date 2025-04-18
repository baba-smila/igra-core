// import { createOffscreenCanvas, promisedDomEvent } from '@igrajs/core/dom.js';
// import { ResourceInstance } from '../types/ResourceInstance.js';
// import { VideoResource } from './VideoResource.js';
// import { VideoResourceOptions } from './VideoResource.types.js';

import { ResourceInstance } from '../types/ResourceInstance.js';

export type AudioResourceInstance = ResourceInstance & {
  mediaStream: MediaStream;
  audioContext: AudioContext;
};

// TODO: Convert audioresourceinstance to a class

// export class VideoResourceInstance
//   implements ResourceInstance<VideoResource, VideoResourceOptions>
// {
//   constructor(src: string, options: VideoResourceOptions);
//   constructor(mediaStream: MediaStream, options: VideoResourceOptions);
//   constructor(
//     srcOrMediaStream: string | MediaStream,
//     public options: VideoResourceOptions,
//   ) {
//     if (typeof srcOrMediaStream === 'string') this.src = srcOrMediaStream;
//     else this.mediaStream = srcOrMediaStream;
//   }

//   type = VideoResource;
//   name?: string;

//   element: HTMLVideoElement;
//   mediaStream?: MediaStream;
//   src?: string;
//   width: number;
//   height: number;
//   fps: number;
//   currentFrame: OffscreenCanvas;
//   private _currentFrameContext: CanvasRenderingContext2D;

//   dispose() {
//     this.element.srcObject = null;
//     this.element.src = '';
//     this.element.remove();
//   }

//   async play() {
//     await this.element.play();
//   }

//   async init() {
//     const [width, height] = this.resolution;

//     this.createVideoElement(width, height);
//     this.createCanvasElement(width, height);

//     // Wait for the metadata to be loaded
//     // This is important to get the video dimensions
//     // and the fps of the video stream
//     await promisedDomEvent(this.element, 'loadedmetadata');

//     // Actual video dimensions
//     this.width = this.element.videoWidth;
//     this.height = this.element.videoHeight;

//     // We can only get the fps from a stream
//     // If we are using a file, we need to calculate it using the video frame callback
//     this.fps = this.mediaStream?.getVideoTracks()[0].getSettings().frameRate;

//     // Wait for the video to be ready to play
//     // We want the resource to be ready
//     await promisedDomEvent(this.element, 'canplay');
//   }

//   private createVideoElement(width: number, height: number) {
//     this.element = document.createElement('video');

//     this.element.width = width;
//     this.element.height = height;
//     this.element.preload = 'auto';

//     if (this.src) this.element.src = this.src;
//     if (this.mediaStream) this.element.srcObject = this.mediaStream;

//     this.element.requestVideoFrameCallback(this.onVideoFrame.bind(this));
//   }

//   private _fpsStart = performance.now();
//   private _fpsCount = 0;
//   private async onVideoFrame() {
//     if (!this.fps) {
//       this._fpsCount++;
//       const elapsedTime = performance.now() - this._fpsStart;

//       if (elapsedTime >= 1000) {
//         this.fps = this._fpsCount;
//         delete this._fpsCount;
//         delete this._fpsStart;
//       }
//     }

//     // Draw the video frame to the canvas
//     this._currentFrameContext.drawImage(
//       this.element,
//       0,
//       0,
//       this.currentFrame.width,
//       this.currentFrame.height,
//     );

//     this.element.requestVideoFrameCallback(this.onVideoFrame.bind(this));
//   }

//   private createCanvasElement(width: number, height: number) {
//     const { canvas, d2 } = createOffscreenCanvas<OffscreenCanvas>(
//       width,
//       height,
//       {
//         willReadFrequently: true,
//       },
//     );

//     this.currentFrame = canvas;
//     this._currentFrameContext = d2;
//   }

//   private get resolution() {
//     const [widthStr, heightStr] = this.options.resolution.split('x');

//     return [parseInt(widthStr), parseInt(heightStr)] as [number, number];
//   }
// }
