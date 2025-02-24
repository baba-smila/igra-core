export async function getDevice(type: 'video' | 'audio', index: number = 0) {
  const devices = await getDevices(type);
  let device = devices[index];

  if (!device) {
    if (index > 0) device = devices[0]; // Try the first device if the index is not 0

    if (!device) throw new Error(`No ${type} devices found`); // Still no device found
  }

  return device;
}

export async function getDevices(type: string) {
  const devices = await navigator.mediaDevices.enumerateDevices();

  return devices.filter((d) => d.kind === `${type}input`);
}
