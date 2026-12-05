import { createApp, defineComponent, ref } from 'vue';
import { DialogContent, DialogDescription, DialogRoot, DialogTitle } from 'reka-ui';
import { z } from 'zod';
import type { VideoCodec, VideoType } from '../../../types/VideoType.js';
import type { VideoRecordingSettings } from '../../videoRecording.js';
import { useDialogDrag } from './useDialogDrag.js';
import { DialogSelect } from './DialogSelect.js';
import './ActionDialog.scss';
import './VideoExportDialog.scss';

export interface VideoExportSettings extends VideoRecordingSettings {
  includeAudio: boolean;
}

export interface VideoExportDialogOptions {
  defaults: VideoExportSettings;
  supportedFormats: readonly VideoType[];
  supportedCodecs: Record<VideoType, readonly VideoCodec[]>;
}

export const VideoExportDialog = defineComponent(
  (props: {
    options: VideoExportDialogOptions;
    finish: (value: VideoExportSettings | null) => void;
  }) => {
    const defaults = props.options.defaults;
    const type = ref<VideoType>(
      props.options.supportedFormats.includes(defaults.type)
        ? defaults.type
        : (props.options.supportedFormats[0] ?? defaults.type),
    );
    const codec = ref<VideoCodec>(
      props.options.supportedCodecs[type.value].includes(defaults.codec)
        ? defaults.codec
        : props.options.supportedCodecs[type.value][0],
    );
    const fps = ref(String(defaults.fps));
    const audioKBitsPerSecond = ref(String(defaults.audioKBitsPerSecond));
    const videoMBitsPerSecond = ref(String(defaults.videoMBitsPerSecond));
    const sampleRate = ref(String(defaults.sampleRate));
    const includeAudio = ref(defaults.includeAudio);
    const error = ref('');
    const drag = useDialogDrag();

    function integer(value: string, min: number, max: number): number | undefined {
      if (!/^\d+$/.test(value.trim())) return undefined;
      const result = z.number().int().min(min).max(max).safeParse(Number(value));
      return result.success ? result.data : undefined;
    }

    function submit() {
      const selectedFps = integer(fps.value, 0, 100);
      const selectedAudioBitrate = integer(
        audioKBitsPerSecond.value,
        1,
        Math.floor(Number.MAX_SAFE_INTEGER / 1000),
      );
      const selectedVideoBitrate = integer(videoMBitsPerSecond.value, 1, 20);
      const selectedSampleRate = integer(sampleRate.value, 1, Number.MAX_SAFE_INTEGER);
      if (!props.options.supportedFormats.includes(type.value)) {
        error.value = 'Select a supported video format.';
      } else if (!props.options.supportedCodecs[type.value].includes(codec.value)) {
        error.value = 'Select a supported video codec.';
      } else if (selectedFps === undefined) {
        error.value = 'FPS must be a whole number from 0 to 100.';
      } else if (selectedVideoBitrate === undefined) {
        error.value = 'Video bitrate must be a whole number from 1 to 20 Mbps.';
      } else if (selectedAudioBitrate === undefined) {
        error.value = 'Audio bitrate must be a positive whole number in kbps.';
      } else if (selectedSampleRate === undefined) {
        error.value = 'Sample rate must be a positive whole number in Hz.';
      } else {
        props.finish({
          type: type.value,
          codec: codec.value,
          fps: selectedFps,
          audioKBitsPerSecond: selectedAudioBitrate,
          videoMBitsPerSecond: selectedVideoBitrate,
          sampleRate: selectedSampleRate,
          includeAudio: includeAudio.value,
        });
      }
    }

    return () => (
      <DialogRoot
        open
        {...{
          'onUpdate:open': (open: boolean) => {
            if (!open) props.finish(null);
          },
        }}
      >
        <div class="igra-action-backdrop">
          <DialogContent
            class="igra-action-dialog igra-video-export-dialog"
            style={{ translate: `${drag.offset.value.x}px ${drag.offset.value.y}px` }}
          >
            <form
              novalidate
              onSubmit={(event: Event) => {
                event.preventDefault();
                submit();
              }}
            >
              <div class="igra-action-drag" onPointerdown={drag.start}>
                <DialogTitle>Record video</DialogTitle>
              </div>
              <DialogDescription>
                Choose video export options. FPS 0 uses the animation frame rate.
              </DialogDescription>
              <div class="igra-video-export-fields">
                <div class="igra-video-export-section">Video</div>
                <label>
                  <span>Format</span>
                  <DialogSelect
                    label="Format"
                    value={type.value}
                    change={(value: string) => {
                      type.value = value as VideoType;
                      if (!props.options.supportedCodecs[type.value].includes(codec.value)) {
                        codec.value = props.options.supportedCodecs[type.value][0];
                      }
                    }}
                    disabled={!props.options.supportedFormats.length}
                    options={props.options.supportedFormats.map((format) => ({ value: format, label: format.toUpperCase() }))}
                  />
                </label>
                <label>
                  <span>Codec</span>
                  <DialogSelect
                    label="Codec"
                    value={codec.value}
                    disabled={!props.options.supportedCodecs[type.value].length}
                    change={(value: string) => { codec.value = value as VideoCodec; }}
                    options={props.options.supportedCodecs[type.value].map((item) => ({ value: item, label: item.toUpperCase() }))}
                  />
                </label>
                <label>
                  <span>FPS</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={fps.value}
                    onInput={(event) => {
                      fps.value = (event.target as HTMLInputElement).value;
                    }}
                  />
                </label>
                <label>
                  <span>Video bitrate (Mbps)</span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    step="1"
                    value={videoMBitsPerSecond.value}
                    onInput={(event) => {
                      videoMBitsPerSecond.value = (event.target as HTMLInputElement).value;
                    }}
                  />
                </label>
                <div class="igra-video-export-section">Audio</div>
                <label class="igra-video-export-audio">
                  <input
                    type="checkbox"
                    checked={includeAudio.value}
                    onChange={(event) => {
                      includeAudio.value = (event.target as HTMLInputElement).checked;
                    }}
                  />
                  <span>Include available audio</span>
                </label>
                <label>
                  <span>Audio bitrate (kbps)</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={audioKBitsPerSecond.value}
                    onInput={(event) => {
                      audioKBitsPerSecond.value = (event.target as HTMLInputElement).value;
                    }}
                  />
                </label>
                <label>
                  <span>Audio sample rate (Hz)</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={sampleRate.value}
                    onInput={(event) => {
                      sampleRate.value = (event.target as HTMLInputElement).value;
                    }}
                  />
                </label>
              </div>
              {error.value && (
                <p class="igra-video-export-error" role="alert">
                  {error.value}
                </p>
              )}
              <div class="igra-action-buttons">
                <button type="button" onClick={() => props.finish(null)}>
                  Cancel
                </button>
                <button type="submit" class="igra-action-primary">
                  Start recording
                </button>
              </div>
            </form>
          </DialogContent>
        </div>
      </DialogRoot>
    );
  },
  { props: ['options', 'finish'] },
);

export function createVideoExportDialog() {
  const pending: Array<{
    options: VideoExportDialogOptions;
    resolve: (value: VideoExportSettings | null) => void;
    reject: (error: unknown) => void;
  }> = [];
  let active:
    { resolve: (value: VideoExportSettings | null) => void; close: () => void } | undefined;
  let disposed = false;

  function showNext() {
    if (disposed || active || !pending.length) return;
    const request = pending.shift()!;
    const host = document.createElement('div');
    document.body.appendChild(host);
    const previous = document.activeElement;
    const app = createApp(VideoExportDialog, {
      options: request.options,
      finish: (value: VideoExportSettings | null) => {
        if (!active) return;
        const current = active;
        active = undefined;
        current.close();
        current.resolve(value);
        showNext();
      },
    });
    active = {
      resolve: request.resolve,
      close: () => {
        app.unmount();
        host.remove();
        if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      },
    };
    try {
      app.mount(host);
    } catch (error) {
      active.close();
      active = undefined;
      request.reject(error);
      showNext();
    }
  }

  return {
    request(options: VideoExportDialogOptions): Promise<VideoExportSettings | null> {
      if (disposed) return Promise.resolve(null);
      return new Promise((resolve, reject) => {
        pending.push({ options, resolve, reject });
        showNext();
      });
    },
    dispose() {
      disposed = true;
      if (active) {
        active.close();
        active.resolve(null);
        active = undefined;
      }
      pending.splice(0).forEach((request) => request.resolve(null));
    },
  };
}
