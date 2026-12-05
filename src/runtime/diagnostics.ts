export interface RenderSample {
  at: number;
  cpuMs: number;
  intervalMs: number | null;
}

export interface RenderMetrics {
  totalRenders: number;
  samples: RenderSample[];
  fps: number | null;
  cpuMeanMs: number | null;
  cpuP95Ms: number | null;
  intervalP95Ms: number | null;
  budgetMs: number | null;
  overBudget: number;
  measuredFrames: number;
}

export interface DiagnosticExtension {
  kind: 'plugins' | 'resources';
  name: string;
  state: 'Initializing' | 'Ready' | 'Disabled' | 'Failed';
}

export interface DiagnosticEvent {
  at: string;
  source: string;
  message: string;
}

const CAPACITY = 600;
const RECENT_MS = 2000;

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function percentile(values: number[]) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  return values[Math.ceil(values.length * 0.95) - 1];
}

export class RuntimeDiagnostics {
  private buffer: (RenderSample | undefined)[] = new Array(CAPACITY);
  private cursor = 0;
  private count = 0;
  private previous?: number;
  private cadenceStart = Infinity;
  private total = 0;
  readonly extensions = new Map<string, DiagnosticExtension>();
  readonly errors: DiagnosticEvent[] = [];

  breakInterval = () => {
    this.previous = undefined;
    this.cadenceStart = Infinity;
  };

  resetMetrics() {
    this.buffer.fill(undefined);
    this.cursor = 0;
    this.count = 0;
    this.total = 0;
    this.breakInterval();
  }

  record(start: number, end: number, continuous: boolean) {
    if (continuous && this.previous === undefined) this.cadenceStart = start;
    if (!continuous) this.cadenceStart = Infinity;
    const intervalMs = continuous && this.previous !== undefined ? start - this.previous : null;
    this.previous = continuous ? start : undefined;
    this.buffer[this.cursor] = {
      at: start,
      cpuMs: Math.max(0, end - start),
      intervalMs: intervalMs !== null && intervalMs > 0 ? intervalMs : null,
    };
    this.cursor = (this.cursor + 1) % CAPACITY;
    this.count = Math.min(CAPACITY, this.count + 1);
    this.total++;
  }

  snapshot(now: number, targetFps: number | undefined, running: boolean): RenderMetrics {
    const samples: RenderSample[] = [];
    for (let i = 0; i < this.count; i++) {
      const sample = this.buffer[(this.cursor - this.count + i + CAPACITY) % CAPACITY];
      if (sample) samples.push({ ...sample });
    }
    const recent = samples.filter((sample) => sample.at >= now - RECENT_MS);
    const cpuSamples = !running && !recent.length ? samples.slice(-1) : recent;
    const cpu = cpuSamples.map((sample) => sample.cpuMs);
    const intervals = recent.flatMap((sample) =>
      sample.at < this.cadenceStart || sample.intervalMs === null ? [] : [sample.intervalMs],
    );
    const intervalMean = mean(intervals);
    const budgetMs =
      targetFps !== undefined && Number.isFinite(targetFps) && targetFps > 0
        ? 1000 / targetFps
        : null;
    return {
      totalRenders: this.total,
      samples,
      fps: running && intervalMean !== null ? 1000 / intervalMean : null,
      cpuMeanMs: mean(cpu),
      cpuP95Ms: percentile(cpu),
      intervalP95Ms: running ? percentile(intervals) : null,
      budgetMs,
      overBudget: budgetMs === null ? 0 : cpu.filter((ms) => ms > budgetMs).length,
      measuredFrames: cpuSamples.length,
    };
  }

  setExtension(
    kind: DiagnosticExtension['kind'],
    name: string,
    state: DiagnosticExtension['state'],
  ) {
    this.extensions.set(`${kind}.${name}`, { kind, name, state });
  }

  error(source: string, error: unknown) {
    this.errors.push({
      at: new Date().toISOString(),
      source,
      message: (error instanceof Error ? error.message : String(error)).slice(0, 4000),
    });
    if (this.errors.length > 50) this.errors.shift();
  }
}
