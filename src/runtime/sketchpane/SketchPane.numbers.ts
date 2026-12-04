const countNames = new Set([
  'count',
  'counts',
  'frames',
  'samples',
  'iterations',
  'segments',
  'vertices',
  'points',
  'seed',
  'index',
  'octaves',
  'fps',
]);
const continuousNames = new Set([
  'speed',
  'scale',
  'ratio',
  'opacity',
  'alpha',
  'intensity',
  'amplitude',
  'angle',
  'rotation',
  'time',
  'duration',
  'offset',
  'gain',
  'weight',
  'threshold',
  'progress',
  'phase',
  'smoothing',
]);

export function inferNumberParams(
  value: number,
  path: string,
): { step: number; pointerScale: number; format: (number: number) => string } {
  if (!Number.isFinite(value)) throw new RangeError(`Non-finite number at "${path}"`);

  const name =
    path
      .split('.')
      .filter((part) => !/^\d+$/.test(part))
      .at(-1) ?? '';
  const tokens = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z]+/);
  const continuous = tokens.some((token) => continuousNames.has(token));
  const count = tokens.some((token) => countNames.has(token));
  let step = Number.isInteger(value) && (count || !continuous) ? 1 : 0.01;

  if (!Number.isInteger(value)) {
    // Drop binary arithmetic noise without losing the exponent of tiny values.
    const [coefficient, exponent = '0'] = Number(value.toPrecision(15)).toString().split('e');
    const places = Math.max(0, (coefficient.split('.')[1]?.length ?? 0) - Number(exponent));
    step = Math.min(step, 10 ** -places || Number.MIN_VALUE);
  }
  // Unit steps cannot change doubles beyond the safe integer range.
  if (Math.abs(value) >= 2 ** 53) {
    step = Math.max(step, 2 ** (Math.floor(Math.log2(Math.abs(value))) - 52));
  }

  // Tweakpane's default formatter only accounts for ten fractional digits.
  return {
    step,
    pointerScale: Math.max(Number.MIN_VALUE, 10 ** (Math.floor(Math.log10(step)) - 1)),
    format: (number: number) =>
      Number.isInteger(number) ? number.toString() : Number(number.toPrecision(15)).toString(),
  };
}
