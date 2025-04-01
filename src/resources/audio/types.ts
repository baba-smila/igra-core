import { d } from '@core/defaults.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { ResourceInstance } from '../types/ResourceInstance.js';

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
  file: '',
  autoGainControl: true,
  echoCancellation: true,
  noiseSuppression: true,
  sampleRate: 8192,
  sampleSize: 16,
  latencyHint: 'balanced',
};

export type AudioResourceInstance = ResourceInstance & {
  stream: MediaStream;
  context: AudioContext;
};
