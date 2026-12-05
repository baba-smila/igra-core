import {
  createSettingsDocument,
  createPresetsDocument,
  parsePresetsDocument,
  type SettingsObject,
  type SettingsValue,
} from './settingsDocument.js';

export interface PresetStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type PresetImportMode = 'merge' | 'replace';

export class PresetStorageError extends Error {
  constructor(operation: 'read' | 'write', cause: unknown) {
    super(`Failed to ${operation} preset storage`, { cause });
    this.name = 'PresetStorageError';
  }
}

export class PresetConflictError extends Error {
  constructor(public readonly conflicts: string[]) {
    super(`Preset conflicts: ${conflicts.join(', ')}`);
    this.name = 'PresetConflictError';
  }
}

interface StoredPresets {
  format: 'igra-preset-library';
  version: 1;
  sketch: string;
  overrides: Record<string, SettingsObject>;
  deleted: string[];
  exclusive?: boolean;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sameValue(left: SettingsValue, right: SettingsValue): boolean {
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, index) => sameValue(item, right[index]))
    );
  }
  if (isObject(left) && isObject(right)) {
    const keys = Object.keys(left);
    return (
      keys.length === Object.keys(right).length &&
      keys.every(
        (key) =>
          Object.hasOwn(right, key) &&
          sameValue(left[key] as SettingsValue, right[key] as SettingsValue),
      )
    );
  }
  return left === right;
}

/**
 * A per-sketch library backed by synchronous Storage-compatible persistence.
 * Values returned by this API are detached copies. Mutations throw on storage failure.
 */
export class PresetLibrary {
  readonly storageKey: string;
  private readonly baseline: SettingsObject;
  private readonly authorPresets: Record<string, SettingsObject>;

  constructor(
    readonly sketch: string,
    baseline: unknown,
    authorPresets: Record<string, unknown>,
    private readonly storage: PresetStorage,
  ) {
    const document = createPresetsDocument(sketch, baseline, authorPresets);
    this.baseline = createSettingsDocument(sketch, baseline).settings;
    this.authorPresets = document.presets;
    this.storageKey = `igra:preset-library:1:${encodeURIComponent(sketch)}`;
  }

  private emptyState(): StoredPresets {
    return {
      format: 'igra-preset-library',
      version: 1,
      sketch: this.sketch,
      overrides: Object.create(null),
      deleted: [],
    };
  }

  private validateName(name: string): void {
    if (typeof name !== 'string') throw new Error('Preset name must be a string');
    const presets = Object.create(null);
    presets[name] = {};
    createPresetsDocument(this.sketch, this.baseline, presets);
  }

  private read(): StoredPresets {
    let text: string | null;
    try {
      text = this.storage.getItem(this.storageKey);
    } catch (error) {
      throw new PresetStorageError('read', error);
    }
    if (text === null) return this.emptyState();
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch (error) {
      throw new Error('Invalid preset library JSON', { cause: error });
    }
    if (
      !isObject(value) ||
      value.format !== 'igra-preset-library' ||
      value.version !== 1 ||
      value.sketch !== this.sketch ||
      !isObject(value.overrides) ||
      !Array.isArray(value.deleted) ||
      (value.exclusive !== undefined && typeof value.exclusive !== 'boolean')
    ) {
      throw new Error('Invalid preset library data');
    }
    const overrides = createPresetsDocument(this.sketch, this.baseline, value.overrides).presets;
    const deleted = new Set<string>();
    for (const name of value.deleted) {
      this.validateName(name);
      if (deleted.has(name) || Object.hasOwn(overrides, name)) {
        throw new Error(`Invalid deleted preset: ${name}`);
      }
      deleted.add(name);
    }
    return { ...this.emptyState(), overrides, deleted: [...deleted], exclusive: value.exclusive === true };
  }

  private write(state: StoredPresets): void {
    const overrides = this.effective(state);
    const deleted = state.deleted.filter((name) => !Object.hasOwn(overrides, name));
    const text = JSON.stringify({ ...state, overrides, deleted, exclusive: true });
    try {
      this.storage.setItem(this.storageKey, text);
    } catch (error) {
      throw new PresetStorageError('write', error);
    }
  }

  private effective(state: StoredPresets): Record<string, SettingsObject> {
    const presets: Record<string, SettingsObject> = Object.create(null);
    const deleted = new Set(state.deleted);
    if (!state.exclusive)
      for (const [name, preset] of Object.entries(this.authorPresets)) {
        if (!deleted.has(name)) presets[name] = preset;
      }
    for (const [name, preset] of Object.entries(state.overrides)) presets[name] = preset;
    return presets;
  }

  private copyPresets(presets: Record<string, unknown>): Record<string, SettingsObject> {
    return createPresetsDocument(this.sketch, this.baseline, presets).presets;
  }

  list(): Record<string, SettingsObject> {
    return this.copyPresets(this.effective(this.read()));
  }

  get(name: string): SettingsObject | undefined {
    this.validateName(name);
    return this.list()[name];
  }

  authorNames(): string[] {
    return Object.keys(this.authorPresets);
  }

  restoreAuthor(name: string): void {
    this.validateName(name);
    if (!Object.hasOwn(this.authorPresets, name))
      throw new Error(`Author preset not found: ${name}`);
    const state = this.read();
    if (state.exclusive) state.overrides[name] = this.authorPresets[name];
    else delete state.overrides[name];
    state.deleted = state.deleted.filter((item) => item !== name);
    this.write(state);
  }

  /** Create a new name, or explicitly overwrite an existing preset with save(). */
  create(name: string, preset: unknown): void {
    this.validateName(name);
    const state = this.read();
    if (Object.hasOwn(this.effective(state), name))
      throw new Error(`Preset already exists: ${name}`);
    this.saveToState(state, name, preset);
    this.write(state);
  }

  save(name: string, preset: unknown): void {
    this.validateName(name);
    const state = this.read();
    this.saveToState(state, name, preset);
    this.write(state);
  }

  private saveToState(state: StoredPresets, name: string, preset: unknown): void {
    const input = Object.create(null);
    input[name] = preset;
    state.overrides[name] = this.copyPresets(input)[name];
    state.deleted = state.deleted.filter((item) => item !== name);
  }

  delete(name: string): void {
    this.validateName(name);
    const state = this.read();
    if (!Object.hasOwn(this.effective(state), name)) throw new Error(`Preset not found: ${name}`);
    delete state.overrides[name];
    if (Object.hasOwn(this.authorPresets, name) && !state.deleted.includes(name)) {
      state.deleted.push(name);
    }
    this.write(state);
  }

  rename(from: string, to: string): void {
    this.validateName(from);
    this.validateName(to);
    const state = this.read();
    const presets = this.effective(state);
    if (!Object.hasOwn(presets, from)) throw new Error(`Preset not found: ${from}`);
    if (from === to) return;
    if (Object.hasOwn(presets, to)) throw new Error(`Preset already exists: ${to}`);
    this.saveToState(state, to, presets[from]);
    delete state.overrides[from];
    if (Object.hasOwn(this.authorPresets, from) && !state.deleted.includes(from)) {
      state.deleted.push(from);
    }
    this.write(state);
  }

  exportDocument(): string {
    return JSON.stringify(createPresetsDocument(this.sketch, this.baseline, this.list()), null, 2);
  }

  private importPlan(text: string, mode: PresetImportMode, state: StoredPresets) {
    if (mode !== 'merge' && mode !== 'replace') throw new Error('Invalid preset import mode');
    const incoming = parsePresetsDocument(text, this.sketch, this.baseline).presets;
    const current = this.effective(state);
    const conflicts = Object.keys(current).filter(
      (name) =>
        (Object.hasOwn(incoming, name) && !sameValue(current[name], incoming[name])) ||
        (mode === 'replace' && !Object.hasOwn(incoming, name)),
    );
    for (const name of state.deleted) {
      if (Object.hasOwn(incoming, name)) conflicts.push(name);
    }
    return { incoming, conflicts };
  }

  /** Preview is advisory: importDocument rechecks conflicts against the latest stored state. */
  previewImport(text: string, mode: PresetImportMode): string[] {
    return this.importPlan(text, mode, this.read()).conflicts;
  }

  importDocument(
    text: string,
    mode: PresetImportMode,
    options: { overwriteConflicts?: boolean } = {},
  ): void {
    const state = this.read();
    const { incoming, conflicts } = this.importPlan(text, mode, state);
    if (conflicts.length && !options.overwriteConflicts) throw new PresetConflictError(conflicts);
    if (mode === 'replace') {
      state.overrides = Object.create(null);
      state.deleted = [...new Set([...state.deleted, ...Object.keys(this.authorPresets)])].filter(
        (name) => !Object.hasOwn(incoming, name),
      );
    }
    for (const [name, preset] of Object.entries(incoming)) this.saveToState(state, name, preset);
    this.write(state);
  }
}
