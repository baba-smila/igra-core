import { d } from '@igrajs/core/defaults.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { SketchPaths } from '@igrajs/core/types/sketch/SketchPaths.js';
import '@igrajs/core/extensions/index.js';
import { toObject } from '@igrajs/core/array.js';

export type AudioResourceSource = 'microphone' | 'system' | 'file';
export const AudioResourceSource: AudioResourceSource[] = ['microphone', 'system', 'file'];

export type AudioResourceOptions = ResourceOptions & {
  source?: AudioResourceSource;
  // Microphone related
  device?: number | string;

  // File related
  url?: string | string[] | object;
  loop?: boolean;
  shuffle?: boolean;

  // Common
  volume?: number;
  mute?: boolean;
  autoGainControl?: boolean;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  sampleRate?: number;
  sampleSize?: number;
  latencyHint?: AudioContextLatencyCategory;
};

export const AudioResourceOptions: AudioResourceOptions = {
  ...d(ResourceOptions),
  source: 'microphone',
  device: 0,
  url: '',
  loop: true,
  shuffle: true,
  volume: 100,
  mute: false,
  autoGainControl: true,
  echoCancellation: false,
  noiseSuppression: false,
  sampleRate: 8192,
  sampleSize: 16,
  latencyHint: 'balanced',
};

export const AudioResourceOptionsPaths: SketchPaths<AudioResourceOptions> = {
  breaking: '*',
  bindings: {
    device: {
      options: null,
    },
    source: {
      options: toObject(AudioResourceSource),
    },
    volume: {
      step: 1,
      max: 100,
      min: 0,
    },
    latencyHint: {
      options: toObject(['balanced', 'interactive', 'playback']),
    },
    sampleRate: {
      options: toObject([1024, 2048, 4096, 8192, 16384, 32768, 65536]),
    },
    sampleSize: {
      options: toObject([8, 16, 32, 64, 128, 256, 512, 1024]),
    },
  },
};
