import { Subject } from 'rxjs';
import { GenericImageData, VideoSource } from './Video.types.js';
import { VideoOptions } from './Video.options.js';
import { defaults } from '@core/defaults.js';
import { ResourceConsume } from '../../types/Resource.js';

export abstract class Video implements ResourceConsume {
  constructor(options: VideoOptions) {
    this.options = defaults(options, VideoOptions);

    this.fps = this.options.fps;
    this.width = this.options.width;
    this.height = this.options.height;
  }

  async dispose() {
    if (this.source) this.source.dispose();
  }

  options: VideoOptions;
  width: number;
  height: number;
  fps: number;
  source: VideoSource;
  imageData: GenericImageData;

  onFrame: Subject<void> = new Subject();

  // private _frame: number = 0;
  // protected triggerOnFrame() {
  //   this._frame++;
  //   this.onFrame.next(this._frame);
  //   if (this._frame == this.fps) this._frame = 0;
  // }

  // everyNthFrame(n: number, callback: (frame: number) => void) {
  //   this.onFrame.subscribe((frame) => {
  //     if (frame % n == 0) callback(frame);
  //   });
  // }

  abstract createVideoSource(): Promise<void>;

  _initialized = false;
  async init() {
    if (this._initialized) return;
    this._initialized = true;

    await this.createVideoSource();
  }
}
