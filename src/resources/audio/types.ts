import { d } from '@core/defaults.js';
import { ResourceConsume, ResourceOptions } from '../types/Resource.js';

export type AudioResourceSource = 'microphone' | 'system' | 'file';
export const AudioResourceSource: AudioResourceSource[] = [
  'microphone',
  'system',
  'file',
];

export type AudioResourceOptions = ResourceOptions & {
  source?: AudioResourceSource;
  device?: number;
  file?: string;
  options?: {
    autoGainControl?: boolean;
    echoCancellation?: boolean;
    noiseSuppression?: boolean;
    sampleRate?: number;
    sampleSize?: number;
    latencyHint?: AudioContextLatencyCategory;
  };
};

export const AudioResourceOptions: AudioResourceOptions = {
  ...d(ResourceOptions),
  source: 'microphone',
  device: 0,
  file: '',
  options: {
    autoGainControl: true,
    echoCancellation: true,
    noiseSuppression: true,
    sampleRate: 8192,
    sampleSize: 16,
    latencyHint: 'balanced',
  },
};

export type AudioResource = ResourceConsume & {
  stream: MediaStream;
  context: AudioContext;
};
