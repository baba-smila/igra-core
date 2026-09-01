export function clamp(input: number, min: number, max: number): number {
  return Math.min(Math.max(input, min), max);
}

export function pulsate(time: number, distance: number): number {
  const half = distance / 2;
  return time % distance > half ? half - (time % half) : time % distance;
}

export function alternator(min: number, max: number, value = 0) {
  let direction = 1;

  return {
    get value() {
      return value;
    },
    step(step: number = 0.1): number {
      value = clamp(value + direction * step, min, max);
      if (value >= max) direction = -1;
      else if (value <= min) direction = 1;
      return value;
    },
  };
}
