import { wait } from '@core/misc.js';
import { getDevice, getDevices } from '../../device.js';
import {
  AudioResourceInstance,
  AudioResourceOptions,
  AudioResourceOptionsBindings,
} from './AudioResource.types.js';
import { Resource } from '../types/Resource.js';
import { AnyPath } from '@core/types/utils.js';

export class AudioResource
  implements Resource<AudioResourceInstance, AudioResourceOptions>
{
  name = 'audio';
  type = AudioResource;

  options: AudioResourceOptions;
  defaults = AudioResourceOptions;
  bindings = AudioResourceOptionsBindings;
  breaking?: AnyPath<AudioResourceOptions>[] = null;

  async init() {
    const devices = await getDevices('audio');

    this.options.device = Math.min(devices.length - 1, this.options.device);

    this.bindings.device.options = devices.toObject(
      (device) => device.label,
      (_, index) => index,
    );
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

    const audio = new Audio(options.url);
    const destNode = audioContext.createMediaStreamDestination();
    const source = audioContext.createMediaElementSource(audio);

    source.connect(destNode);
    source.connect(audioContext.destination);

    audio.loop = options.loop;
    audio.volume = options.volume / 100;
    audio.muted = options.mute;

    return {
      type: AudioResource,
      audioContext,
      mediaStream: destNode.stream,
      start: async () => await audio.play(),
      restart: async () => {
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
