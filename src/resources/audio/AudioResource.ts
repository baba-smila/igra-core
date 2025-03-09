import { wait } from '@core/misc.js';
import { getDevice, getDevices } from '../../device.js';
import {
  AudioResourceInstance,
  AudioResourceOptions,
  AudioResourceSource,
} from './types.js';
import { tryThenOnBodyClick } from '../../dom.js';
import { Resource } from '../types/Resource.js';
import { SketchPaneBindings } from '@core/types/sketch/SketchPaneOptions.js';
import { AnyPath, Path } from '@core/types/utils.js';

export class AudioResource
  implements Resource<AudioResourceInstance, AudioResourceOptions>
{
  type = 'audio';
  name: string;
  defaults = AudioResourceOptions;
  // TODO: Implement audio bindings
  bindings?: SketchPaneBindings<AudioResourceOptions> = {
    device: {
      options: null,
    },
    source: {
      options: AudioResourceSource.toObject(),
    },
    latencyHint: {
      options: ['balanced', 'interactive', 'playback'].toObject(),
    },
    sampleRate: {
      options: [1024, 2048, 4096, 8192, 16384, 32768, 65536].toObject(),
    },
    sampleSize: {
      options: [8, 16, 32, 64, 128, 256, 512, 1024].toObject(),
    },
  };
  // TODO: Implement audio breaking
  breaking?: AnyPath<AudioResourceOptions>[] = [];

  async loadBindings() {
    const devices = await getDevices('audio');

    this.bindings.device.options = devices.toObject(
      (device) => device.label,
      (_, index) => index,
    );
  }

  async createInstance(options: AudioResourceOptions) {
    switch (options.source) {
      case 'microphone':
        return await this.createMicrophoneInstance(options);
      case 'system':
        return await this.createSystemInstance(options);
      case 'file':
        return await this.createFileInstance(options);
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
      type: 'audio',
      stream,
      context: await this.createAudioContext(options),
      dispose: () => {},
    } as AudioResourceInstance;
  }

  async createFileInstance(options: AudioResourceOptions) {
    const context = await this.createAudioContext(options);

    const audio = new Audio(options.file);
    const stream = context.createMediaStreamDestination();
    const source = context.createMediaElementSource(audio);

    source.connect(stream);
    source.connect(context.destination);

    audio.loop = true;
    audio.volume = 1;
    audio.muted = false;

    await audio.play();

    return {
      type: 'audio',
      context,
      stream: stream.stream,
      dispose: () => {
        audio.src = '';
        audio.pause();
        audio.remove();
      },
    } as AudioResourceInstance;
  }

  async createSystemInstance(options: AudioResourceOptions) {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      audio: options,
    });

    return {
      type: 'audio',
      stream,
      context: await this.createAudioContext(options),
      dispose: () => {},
    } as AudioResourceInstance;
  }

  async createAudioContext(options: AudioResourceOptions) {
    await wait(100);

    return new AudioContext(options);
  }
}
