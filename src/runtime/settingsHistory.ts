/**
 * An independent history for JSON-compatible settings. The caller owns the live
 * settings and chooses which user actions constitute a transaction.
 */
export type HistoryValue =
  null | boolean | number | string | HistoryValue[] | { [key: string]: HistoryValue };
export type HistorySettings = { [key: string]: HistoryValue };

export interface HistoryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface HistoryConflict {
  path: string[];
  expected: { exists: boolean; value?: HistoryValue };
  actual: { exists: boolean; value?: HistoryValue };
  desired: { exists: boolean; value?: HistoryValue };
  blockedBy?: { path: string[]; actual: { exists: boolean; value?: HistoryValue } };
}

export type HistoryResult =
  | { status: 'empty' }
  | { status: 'conflict'; conflicts: HistoryConflict[] }
  | { status: 'applied'; settings: HistorySettings };

interface Entry {
  before: HistorySettings;
  after: HistorySettings;
}

interface Document {
  format: 'igra-settings-history';
  version: 1;
  sketch: string;
  baseline: HistorySettings;
  undo: Entry[];
  redo: Entry[];
}

interface Slot {
  exists: boolean;
  value?: HistoryValue;
}

interface Change {
  path: string[];
  before: Slot;
  after: Slot;
}

const LIMIT = 100;
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copy(value: unknown, ancestors = new Set<object>()): HistoryValue {
  if (value === null) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'object') throw new Error('Settings must contain only JSON values');
  if (ancestors.has(value)) throw new Error('Settings must not contain cycles');
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  ) {
    throw new Error('Settings must contain only plain objects');
  }
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      const keys = Reflect.ownKeys(value);
      if (
        keys.some(
          (key) =>
            key !== 'length' &&
            (typeof key !== 'string' || !/^(0|[1-9]\d*)$/.test(key) || Number(key) >= value.length),
        )
      ) {
        throw new Error('Settings arrays must not have extra properties');
      }
      return Array.from({ length: value.length }, (_, index) => {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (!descriptor || !('value' in descriptor)) throw new Error('Invalid settings array');
        return copy(descriptor.value, ancestors);
      });
    }
    const result: HistorySettings = {};
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== 'string' || forbidden.has(key)) throw new Error('Invalid settings key');
      const descriptor = Object.getOwnPropertyDescriptor(value, key)!;
      if (!descriptor.enumerable || !('value' in descriptor)) {
        throw new Error('Settings properties must be enumerable data properties');
      }
      result[key] = copy(descriptor.value, ancestors);
    }
    return result;
  } finally {
    ancestors.delete(value);
  }
}

function copySettings(value: unknown): HistorySettings {
  if (!isObject(value)) throw new Error('Settings must be an object');
  return copy(value) as HistorySettings;
}

function equal(a: HistoryValue, b: HistoryValue): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, i) => equal(value, b[i]));
  }
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every(
        (key) => Object.hasOwn(b, key) && equal(a[key] as HistoryValue, b[key] as HistoryValue),
      )
    );
  }
  return false;
}

function changes(before: HistorySettings, after: HistorySettings): Change[] {
  const result: Change[] = [];
  function visit(a: HistorySettings, b: HistorySettings, path: string[]) {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const hasA = Object.hasOwn(a, key);
      const hasB = Object.hasOwn(b, key);
      const next = [...path, key];
      if (hasA && hasB && isObject(a[key]) && isObject(b[key])) {
        visit(a[key] as HistorySettings, b[key] as HistorySettings, next);
      } else if (!hasA || !hasB || !equal(a[key], b[key])) {
        result.push({
          path: next,
          before: hasA ? { exists: true, value: a[key] } : { exists: false },
          after: hasB ? { exists: true, value: b[key] } : { exists: false },
        });
      }
    }
  }
  visit(before, after, []);
  return result;
}

function slotAt(settings: HistorySettings, path: string[]): Slot {
  let current: HistoryValue = settings;
  for (const key of path) {
    if (!isObject(current) || !Object.hasOwn(current, key)) return { exists: false };
    current = current[key] as HistoryValue;
  }
  return { exists: true, value: current };
}

function sameSlot(a: Slot, b: Slot): boolean {
  return a.exists === b.exists && (!a.exists || equal(a.value!, b.value!));
}

function writeSlot(settings: HistorySettings, path: string[], slot: Slot): void {
  let parent = settings;
  for (const key of path.slice(0, -1)) {
    if (!isObject(parent[key])) parent[key] = {};
    parent = parent[key] as HistorySettings;
  }
  const key = path[path.length - 1];
  if (slot.exists) parent[key] = copy(slot.value);
  else delete parent[key];
}

function readDocument(text: string, sketch: string): Document {
  const value: unknown = JSON.parse(text);
  if (
    !isObject(value) ||
    value.format !== 'igra-settings-history' ||
    value.version !== 1 ||
    value.sketch !== sketch ||
    !Array.isArray(value.undo) ||
    !Array.isArray(value.redo) ||
    value.undo.length + value.redo.length > LIMIT
  ) {
    throw new Error('Invalid settings history document');
  }
  const readEntries = (entries: unknown[]): Entry[] =>
    entries.map((entry) => {
      if (!isObject(entry)) throw new Error('Invalid settings history entry');
      const before = copySettings(entry.before);
      const after = copySettings(entry.after);
      if (!changes(before, after).length) throw new Error('Invalid settings history entry');
      return { before, after };
    });
  return {
    format: 'igra-settings-history',
    version: 1,
    sketch,
    baseline: copySettings(value.baseline),
    undo: readEntries(value.undo),
    redo: readEntries(value.redo),
  };
}

/**
 * Uses a stable sketch identity, not a display name that can change. Baseline
 * must be the original settings, not the current (possibly persisted) settings.
 * Storage is injected; localStorage is one possible adapter.
 */
export class SettingsHistory {
  readonly key: string;
  readonly loadStatus: 'new' | 'loaded' | 'stale';
  private document: Document;
  private stored: string | null;
  private stale: boolean;

  constructor(
    sketch: string,
    baseline: unknown,
    private storage: HistoryStorage,
  ) {
    if (!sketch.trim()) throw new Error('Sketch identity must not be empty');
    this.key = `igra:settings-history:v1:${encodeURIComponent(sketch)}`;
    const original = copySettings(baseline);
    this.stored = storage.getItem(this.key);
    const loaded = this.stored === null ? null : readDocument(this.stored, sketch);
    this.stale = loaded !== null && !equal(loaded.baseline, original);
    this.loadStatus = this.stale ? 'stale' : loaded ? 'loaded' : 'new';
    this.document =
      loaded && !this.stale
        ? loaded
        : {
            format: 'igra-settings-history',
            version: 1,
            sketch,
            baseline: original,
            undo: [],
            redo: [],
          };
  }

  get undoCount(): number {
    return this.document.undo.length;
  }
  get redoCount(): number {
    return this.document.redo.length;
  }

  /** Explicitly discard a stale or unwanted history and persist the empty baseline. */
  reset(): void {
    this.save({ ...this.document, undo: [], redo: [] });
    this.stale = false;
  }

  /** Record one completed user action. No-op actions do not clear redo. */
  record(before: unknown, after: unknown): boolean {
    this.assertReady();
    const entry = { before: copySettings(before), after: copySettings(after) };
    if (!changes(entry.before, entry.after).length) return false;
    this.save({
      ...this.document,
      undo: [...this.document.undo, entry].slice(-LIMIT),
      redo: [],
    });
    return true;
  }

  undo(current: unknown, force = false): HistoryResult {
    return this.apply('undo', current, force);
  }

  redo(current: unknown, force = false): HistoryResult {
    return this.apply('redo', current, force);
  }

  private assertReady(): void {
    if (this.stale) throw new Error('Settings history baseline is stale; reset it explicitly');
  }

  private save(document: Document): void {
    if (this.storage.getItem(this.key) !== this.stored) {
      throw new Error('Settings history changed in storage; reload before continuing');
    }
    const text = JSON.stringify(document);
    this.storage.setItem(this.key, text);
    this.stored = text;
    this.document = document;
  }

  private apply(direction: 'undo' | 'redo', current: unknown, force: boolean): HistoryResult {
    this.assertReady();
    const source = this.document[direction];
    if (!source.length) return { status: 'empty' };
    const settings = copySettings(current);
    const entry = source[source.length - 1];
    const patches = changes(entry.before, entry.after);
    const conflicts: HistoryConflict[] = [];
    for (const patch of patches) {
      const expected = direction === 'undo' ? patch.after : patch.before;
      const desired = direction === 'undo' ? patch.before : patch.after;
      const actual = slotAt(settings, patch.path);
      // An absent or non-object ancestor is itself a conflict, even if the leaf
      // is expected to be absent: applying would replace or recreate that parent.
      let blockedBy: HistoryConflict['blockedBy'];
      for (let index = 1; index < patch.path.length; index++) {
        const path = patch.path.slice(0, index);
        const ancestor = slotAt(settings, path);
        if (!ancestor.exists || !isObject(ancestor.value)) {
          blockedBy = { path, actual: copySlot(ancestor) };
          break;
        }
      }
      if (blockedBy || !sameSlot(actual, expected)) {
        conflicts.push({
          path: [...patch.path],
          expected: copySlot(expected),
          actual: copySlot(actual),
          desired: copySlot(desired),
          ...(blockedBy ? { blockedBy } : {}),
        });
      }
    }
    if (conflicts.length && !force) return { status: 'conflict', conflicts };
    for (const patch of patches) {
      writeSlot(settings, patch.path, direction === 'undo' ? patch.before : patch.after);
    }
    const destination = direction === 'undo' ? 'redo' : 'undo';
    this.save({
      ...this.document,
      [direction]: source.slice(0, -1),
      [destination]: [...this.document[destination], entry],
    });
    return { status: 'applied', settings };
  }
}

function copySlot(slot: Slot): Slot {
  return slot.exists ? { exists: true, value: copy(slot.value) } : { exists: false };
}
