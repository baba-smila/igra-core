import { d } from '@core/defaults.js';
import { ResourceOptions } from '../types/ResourceOptions.js';
import { ResourceInstance } from '../types/ResourceInstance.js';
import { SketchPaneBindings } from '@core/sketchpane/SketchPane.options.js';
import { SketchPathOptions } from '@core/types/sketch/SketchPathOptions.js';

export type AudioResourceSource = 'microphone' | 'system' | 'file';
export const AudioResourceSource: AudioResourceSource[] = [
  'microphone',
  'system',
  'file',
];

export type AudioResourceOptions = ResourceOptions & {
  source?: AudioResourceSource;
  // Microphone related
  device?: number | string;

  // File related
  url?: string;
  loop?: boolean;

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
  volume: 100,
  mute: false,
  autoGainControl: true,
  echoCancellation: true,
  noiseSuppression: true,
  sampleRate: 8192,
  sampleSize: 16,
  latencyHint: 'balanced',
};

export const AudioResourceOptionsPaths: SketchPathOptions<AudioResourceOptions> =
  {
    bindings: {
      device: {
        options: null,
      },
      source: {
        options: AudioResourceSource.toObject(),
      },
      volume: {
        step: 1,
        max: 100,
        min: 0,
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
    },
  };

