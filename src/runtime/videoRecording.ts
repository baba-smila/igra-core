import type { VideoCodec, VideoType } from '../types/VideoType.js';
import type { SketchExportSettings } from '../types/sketch/SketchSettings.types.js';

export type VideoRecordingSettings = Required<NonNullable<SketchExportSettings['video']>>;

const codecNames: Record<VideoCodec, string> = {
  vp8: 'vp8',
  vp9: 'vp9',
  h264: 'avc1.42E01E',
  h265: 'hev1.1.6.L93.B0',
};

export const videoCodecs: readonly VideoCodec[] = ['vp8', 'vp9', 'h264', 'h265'];
export const videoFormats: readonly VideoType[] = ['webm', 'mp4'];

export function videoMimeType(type: VideoType, codec: VideoCodec): string {
  return `video/${type};codecs=${codecNames[codec]}`;
}

export function supportedVideoCodecs(type: VideoType): VideoCodec[] {
  return videoCodecs.filter((codec) => MediaRecorder.isTypeSupported(videoMimeType(type, codec)));
}
