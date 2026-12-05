import { getDevice, getDevices } from '../../device.js';
import { AudioResourceOptions, AudioResourceOptionsPaths } from './AudioResource.types.js';
import { Resource } from '../types/Resource.js';
import { AudioResourceInstance } from './AudioResourceInstance.js';
import { filterObjects, extractStrings } from '@igrajs/core/object.js';
import { toObject } from '@igrajs/core/array.js';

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

    return await this.createInitializedInstance(stream, options);
  }

  async createFileInstance(options: AudioResourceOptions) {
    const urls = extractStrings(options.url);

    return await this.createInitializedInstance(urls, options);
  }

  async createSystemInstance(options: AudioResourceOptions) {
    const mediaStream = await navigator.mediaDevices.getDisplayMedia({
      audio: options,
    });

    return await this.createInitializedInstance(mediaStream, options);
  }

  private async createInitializedInstance(source: MediaStream | string[], options: AudioResourceOptions) {
    const instance = new AudioResourceInstance(source as any, options);
    await instance.init();
    return instance;
  }
}
