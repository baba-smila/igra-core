import logger from './internal/logger.js';

export async function getDevice(
  type: 'video' | 'audio',
  idOrNameOrIndex: string | number,
) {
  let idOrName: string, index: number;
  if (typeof idOrNameOrIndex === 'string') idOrName = idOrNameOrIndex;
  else index = idOrNameOrIndex;

  const devices = await getDevices(type);

  if (!devices.length) throw new Error(`No ${type} devices found.`); // No devices found

  let device: MediaDeviceInfo;
  if (index) device = devices[index];
  else if (idOrName)
    device = devices.find(
      (d) => d.deviceId === idOrName || d.label.includes(idOrName),
    );

  if (!device) {
    device = devices[0];

    logger.warn(
      `No ${type} device found with index or id, index or name ${idOrNameOrIndex}, using '${device.label}' instead.`,
    );
  }

  return device;
}

export async function getDevices(type: string) {
  const devices = await navigator.mediaDevices.enumerateDevices();

  return devices.filter((d) => d.kind === `${type}input`);
}
