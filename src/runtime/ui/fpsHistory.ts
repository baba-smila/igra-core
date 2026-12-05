import type { RenderSample } from '../diagnostics.js';

const BUCKET_MS = 250;
const BUCKETS = 40;

export function fpsHistory(samples: RenderSample[], now: number, running: boolean) {
  const end = Math.floor((running ? now : (samples.at(-1)?.at ?? now)) / BUCKET_MS);
  const intervals = new Array<number>(BUCKETS).fill(0);
  const counts = new Array<number>(BUCKETS).fill(0);
  for (const sample of samples) {
    const index = Math.floor(sample.at / BUCKET_MS) - end + BUCKETS - 1;
    if (index < 0 || index >= BUCKETS || sample.intervalMs === null) continue;
    intervals[index] += sample.intervalMs;
    counts[index]++;
  }
  return counts.map((count, index) => (count ? (1000 * count) / intervals[index] : null));
}

export function fpsSparkline(history: (number | null)[], targetFps: number | null) {
  const ceiling = Math.max(60, targetFps ?? 0, ...history.map((fps) => fps ?? 0)) * 1.1;
  const paths: string[] = [];
  let segment = '';
  history.forEach((fps, index) => {
    if (fps === null) {
      if (segment) paths.push(segment);
      segment = '';
      return;
    }
    const x = 2 + (index / Math.max(1, history.length - 1)) * 84;
    const y = 18 - (fps / ceiling) * 16;
    segment += `${segment ? ' L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  if (segment) paths.push(segment);
  return {
    paths,
    targetY: targetFps !== null && targetFps > 0 ? 18 - (targetFps / ceiling) * 16 : null,
    ceiling,
  };
}
