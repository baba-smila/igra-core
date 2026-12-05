import { shuffle } from '@igrajs/core/array.js';
import { tryThenOnBodyClick } from '@igrajs/core/dom.js';
import { wait } from '@igrajs/core/misc.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
import { AudioResource } from './AudioResource.js';
import { AudioResourceOptions } from './AudioResource.types.js';

export class AudioResourceInstance implements ResourceInstance<
  AudioResource,
  AudioResourceOptions
> {
  constructor(mediaStream: MediaStream, options: AudioResourceOptions);
  constructor(urls: string[], options: AudioResourceOptions);
  constructor(
    source: MediaStream | string[],
    public options: AudioResourceOptions,
  ) {
    if (source instanceof MediaStream) this.mediaStream = source;
    else this.urls = source;
  }

  type = AudioResource;
  name?: string;
  audioContext: AudioContext;
  mediaStream: MediaStream;
  element?: HTMLAudioElement;
  private urls: string[];
  private destination?: MediaStreamAudioDestinationNode;
  private shuffleQueue: number[] = [];
  private trackIndex = 0;

  async init() {
    await wait(100);
    this.audioContext = new AudioContext(this.options);

    if (this.mediaStream) return;

    this.trackIndex = this.options.shuffle ? this.nextShuffleIndex() : 0;
    this.element = new Audio(this.urls[this.trackIndex]);
    this.destination = this.audioContext.createMediaStreamDestination();

    const source = this.audioContext.createMediaElementSource(this.element);
    source.connect(this.destination);
    source.connect(this.audioContext.destination);

    this.mediaStream = this.destination.stream;
    this.element.loop = this.options.loop && this.urls.length === 1;
    this.element.volume = this.options.volume / 100;
    this.element.muted = this.options.mute;

    if (this.urls.length > 1) this.element.addEventListener('ended', this.playNext);
  }

  async start() {
    if (this.element) await tryThenOnBodyClick(() => this.element.play());
  }

  async restart() {
    if (!this.element) return;

    this.shuffleQueue = [];
    this.trackIndex = this.options.shuffle ? this.nextShuffleIndex() : 0;
    this.element.src = this.urls[this.trackIndex];
    this.element.pause();
    this.element.currentTime = 0;
    await this.element.play();
  }

  pause() {
    this.element?.pause();
  }

  stop() {
    if (!this.element) return;

    this.element.pause();
    this.element.currentTime = 0;
  }

  dispose() {
    if (!this.element) return;

    this.element.removeEventListener('ended', this.playNext);
    this.element.src = '';
    this.element.pause();
    this.element.remove();
  }

  private nextShuffleIndex() {
    if (this.shuffleQueue.length === 0)
      this.shuffleQueue = shuffle(this.urls.map((_, index) => index));

    return this.shuffleQueue.pop();
  }

  private playNext = async () => {
    if (this.options.shuffle) {
      this.trackIndex = this.nextShuffleIndex();
    } else {
      this.trackIndex++;
      if (this.trackIndex >= this.urls.length) {
        if (!this.options.loop) return;
        this.trackIndex = 0;
      }
    }

    this.element.src = this.urls[this.trackIndex];
    await this.element.play();
  };
}
