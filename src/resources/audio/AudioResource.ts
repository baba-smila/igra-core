import { wait } from '@igrajs/core/misc.js';
import { getDevice, getDevices } from '../../device.js';
import { AudioResourceOptions, AudioResourceOptionsPaths } from './AudioResource.types.js';
import { Resource } from '../types/Resource.js';
import { AudioResourceInstance } from './AudioResourceInstance.js';
import { filterObjects, extractStrings } from '@igrajs/core/object.js';
import { toObject, shuffle } from '@igrajs/core/array.js';
import { tryThenOnBodyClick } from '@igrajs/core/dom.js';

export class AudioResource extends Resource<AudioResourceInstance, AudioResourceOptions> {
  name = 'audio';
  type = AudioResource;
  defaults = AudioResourceOptions;
  paths = AudioResourceOptionsPaths;

  async init() {
    const { device } = this.options;
    const devices = await getDevices('audio');
    const dev = await getDevice('audio', device);

    this.options.device = devices.findIndex((device) => device.deviceId === dev.deviceId);

    this.paths.bindings.device.options = toObject(
      devices,
      (device) => device.label,
      (_, index) => index,
    );

    if (ASSETS.audio) {
      this.paths.bindings.url = {
        options: filterObjects(ASSETS.audio),
      };
    }
  }

  async createInstance() {
    switch (this.options.source) {
      case 'microphone':
        return await this.createMicrophoneInstance(this.options);
      case 'system':
        return await this.createSystemInstance(this.options);
      case 'file':
        return await this.createFileInstance(this.options);
    }
  }

  async createMicrophoneInstance(options: AudioResourceOptions) {
    const device = await getDevice('audio', options.device);

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: device.deviceId,
        ...options,
      },
    });

    return {
      type: AudioResource,
      mediaStream: stream,
      audioContext: await this.createAudioContext(options),
      start: async () => {},
      dispose: () => {},
    } as AudioResourceInstance;
  }

  async createFileInstance(options: AudioResourceOptions) {
    const audioContext = await this.createAudioContext(options);

    const urls = extractStrings(options.url);

    // Shuffle bag: draws every track once in random order before reshuffling for the next round
    let shuffleQueue: number[] = [];
    const nextShuffleIndex = () => {
      if (shuffleQueue.length === 0) shuffleQueue = shuffle(urls.map((_, i) => i));
      return shuffleQueue.pop()!;
    };

    let trackIndex = options.shuffle ? nextShuffleIndex() : 0;

    const audio = new Audio(urls[trackIndex]);
    const destNode = audioContext.createMediaStreamDestination();
    const source = audioContext.createMediaElementSource(audio);

    source.connect(destNode);
    source.connect(audioContext.destination);

    // A single track loops itself; a playlist loops around instead once every track has played
    audio.loop = options.loop && urls.length === 1;
    audio.volume = options.volume / 100;
    audio.muted = options.mute;

    const playNext = async () => {
      if (options.shuffle) {
        trackIndex = nextShuffleIndex();
      } else {
        trackIndex++;
        if (trackIndex >= urls.length) {
          if (!options.loop) return;
          trackIndex = 0;
        }
      }

      audio.src = urls[trackIndex];
      await audio.play();
    };

    if (urls.length > 1) audio.addEventListener('ended', playNext);

    return {
      type: AudioResource,
      audioContext,
      mediaStream: destNode.stream,
      start: async () => await tryThenOnBodyClick(() => audio.play()),
      restart: async () => {
        shuffleQueue = [];
        trackIndex = options.shuffle ? nextShuffleIndex() : 0;
        audio.src = urls[trackIndex];
        audio.pause();
        audio.currentTime = 0;
        await audio.play();
      },
      stop: async () => {
        audio.pause();
        audio.currentTime = 0;
      },
      pause: () => audio.pause(),
      dispose: () => {
        audio.removeEventListener('ended', playNext);
        audio.src = '';
        audio.pause();
        audio.remove();
      },
    } satisfies AudioResourceInstance;
  }

  async createSystemInstance(options: AudioResourceOptions) {
    const mediaStream = await navigator.mediaDevices.getDisplayMedia({
      audio: options,
    });

    return {
      type: AudioResource,
      mediaStream,
      audioContext: await this.createAudioContext(options),
      dispose: () => {},
    } satisfies AudioResourceInstance;
  }

  async createAudioContext(options: AudioResourceOptions) {
    // A 100 ms delay is required to allow the audio context to be created
    // An error is being thrown if the audio context is created too quickly on page load
    await wait(100);

    return new AudioContext(options);
  }
}
