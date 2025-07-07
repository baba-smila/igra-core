import logger from './internal/logger.js';

export async function getDevice(
  type: 'video' | 'audio',
  idOrNameOrIndex: string | number,
) {
  const devices = await getDevices(type);
  if (!devices.length) throw new Error(`No ${type} devices found.`); // No devices found

  let idOrName: string, index: number;
  if (typeof idOrNameOrIndex === 'string') idOrName = idOrNameOrIndex;
  else if (typeof idOrNameOrIndex == 'number') index = idOrNameOrIndex;
  else index = 0;

  let device: MediaDeviceInfo;
  if (idOrName)
    device = devices.find(
      (d) => d.deviceId === idOrName || d.label.includes(idOrName),
    );
  else device = devices[index];

  if (!device) {
    device = devices[0];

    logger.warn(
      `No ${type} device found with index, id or part of name '${idOrNameOrIndex}', using '${device.label}' instead.`,
    );
  }

  return device;
}

export async function getDevices(type: string) {
  const devices = await navigator.mediaDevices.enumerateDevices();

  return devices.filter((d) => d.kind === `${type}input`);
}
