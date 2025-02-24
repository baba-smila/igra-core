import { wait } from '@core/misc.js';
import { getDevice } from '../../device.js';
import { AudioResource, AudioResourceOptions } from './types.js';
import { tryThenOnBodyClick } from '../../dom.js';

export async function createAudioResource(options: AudioResourceOptions) {
  switch (options.source) {
    case 'microphone':
      return await tryThenOnBodyClick(
        async () => await createMicrophoneStream(options),
      );
    case 'system':
      return await tryThenOnBodyClick(
        async () => await createSystemStream(options),
      );
    case 'file':
      return await tryThenOnBodyClick(
        async () => await createFileStream(options.file, options),
      );
  }
}

export async function createMicrophoneStream(options: AudioResourceOptions) {
  const device = await getDevice('audio', options.device);

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: device.deviceId,
      ...options.options,
    },
  });

  return {
    stream,
    context: await createAudioContext(options),
    dispose: () => {},
  } as AudioResource;
}

export async function createFileStream(
  url: string,
  options: AudioResourceOptions,
) {
  const context = await createAudioContext(options);

  const audio = new Audio(url);
  const stream = context.createMediaStreamDestination();
  const source = context.createMediaElementSource(audio);

  source.connect(stream);
  source.connect(context.destination);

  audio.loop = true;
  audio.volume = 1;
  audio.muted = false;

  await audio.play();

  return {
    context,
    stream: stream.stream,
    dispose: () => {
      audio.src = '';
      audio.pause();
      audio.remove();
    },
  } as AudioResource;
}

export async function createSystemStream(options: AudioResourceOptions) {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    audio: options.options,
  });

  return {
    stream,
    context: await createAudioContext(options),
    dispose: () => {},
  } as AudioResource;
}

export async function createAudioContext(options: AudioResourceOptions) {
  await wait(100);

  return new AudioContext(options.options);
}
