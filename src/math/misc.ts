export function clamp(input: number, min: number, max: number): number {
  return Math.min(Math.max(input, min), max);
}

export function pulsate(time: number, distance: number): number {
  const half = distance / 2;
  return time % distance > half ? half - (time % half) : time % distance;
}
