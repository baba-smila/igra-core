export type SettingsValue =
  null | boolean | number | string | SettingsValue[] | { [key: string]: SettingsValue };

export type SettingsObject = { [key: string]: SettingsValue };

export interface SettingsDocument {
  format: 'igra-settings';
  version: 1;
  sketch: string;
  settings: SettingsObject;
}

export interface PresetsDocument {
  format: 'igra-presets';
  version: 1;
  sketch: string;
  presets: Record<string, SettingsObject>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function copyValue(value: unknown, path: string, ancestors: Set<object>): SettingsValue {
  if (value === null) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'object') throw new Error(`${path} is not a JSON-compatible value`);
  if (ancestors.has(value)) throw new Error(`${path} contains a circular reference`);
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  ) {
    throw new Error(`${path} is not a plain object`);
  }

  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      return Array.from({ length: value.length }, (_, index) => {
        if (!Object.hasOwn(value, index)) throw new Error(`${path}[${index}] is missing`);
        return copyValue(value[index], `${path}[${index}]`, ancestors);
      });
    }

    const result: SettingsObject = Object.create(null);
    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value))) {
      if (!descriptor.enumerable) continue;
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        throw new Error(`${path}.${key} is not allowed`);
      }
      if (!('value' in descriptor)) throw new Error(`${path}.${key} is an accessor`);
      result[key] = copyValue(descriptor.value, `${path}.${key}`, ancestors);
    }
    return result;
  } finally {
    ancestors.delete(value);
  }
}

function copyObject(value: unknown, path: string): SettingsObject {
  if (!isObject(value)) throw new Error(`${path} must be an object`);
  const copy = copyValue(value, path, new Set());
  if (!isObject(copy)) throw new Error(`${path} must be an object`);
  return copy as SettingsObject;
}

function validatePartial(value: SettingsValue, baseline: SettingsValue, path: string): void {
  if (Array.isArray(value)) {
    if (!Array.isArray(baseline)) throw new Error(`${path} must match the current settings type`);
    if (baseline.length) {
      value.forEach((item, index) =>
        validatePartial(item, baseline[Math.min(index, baseline.length - 1)], `${path}[${index}]`),
      );
    }
    return;
  }
  if (isObject(value)) {
    if (!isObject(baseline)) throw new Error(`${path} must match the current settings type`);
    for (const [key, item] of Object.entries(value)) {
      if (!Object.hasOwn(baseline, key)) throw new Error(`${path}.${key} is not in this sketch`);
      validatePartial(item as SettingsValue, baseline[key] as SettingsValue, `${path}.${key}`);
    }
    return;
  }
  if (value !== null && baseline !== null && typeof value !== typeof baseline) {
    throw new Error(`${path} must match the current settings type`);
  }
  if ((value === null) !== (baseline === null)) {
    throw new Error(`${path} must match the current settings type`);
  }
}

export function createSettingsDocument(
  sketch: string,
  settings: unknown,
): SettingsDocument {
  if (!sketch.trim()) throw new Error('Sketch name must not be empty');
  const copiedSettings = copyObject(settings, 'settings');
  return { format: 'igra-settings', version: 1, sketch, settings: copiedSettings };
}

export function createPresetsDocument(
  sketch: string,
  baseline: unknown,
  presets: Record<string, unknown>,
): PresetsDocument {
  if (!sketch.trim()) throw new Error('Sketch name must not be empty');
  const copiedSettings = copyObject(baseline, 'original settings');
  const copiedPresets: Record<string, SettingsObject> = Object.create(null);
  for (const [name, preset] of Object.entries(presets)) {
    if (!name.trim() || name === '__proto__' || name === 'constructor' || name === 'prototype') {
      throw new Error(`Invalid preset name: ${name}`);
    }
    copiedPresets[name] = copyObject(preset, `presets.${name}`);
    validatePartial(copiedPresets[name], copiedSettings, `presets.${name}`);
  }
  return {
    format: 'igra-presets',
    version: 1,
    sketch,
    presets: copiedPresets,
  };
}

export function parseSettingsDocument(
  text: string,
  sketch: string,
  baseline: unknown,
): SettingsDocument {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(
      `Invalid settings JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (!isObject(value) || value.format !== 'igra-settings' || value.version !== 1) {
    throw new Error('Unsupported settings document format or version');
  }
  if (value.sketch !== sketch) throw new Error('Settings document belongs to a different sketch');
  const copiedBaseline = copyObject(baseline, 'original settings');
  const document = createSettingsDocument(sketch, value.settings);
  validatePartial(document.settings, copiedBaseline, 'settings');
  return document;
}

export function parsePresetsDocument(text: string, sketch: string, baseline: unknown): PresetsDocument {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error('Invalid presets JSON', { cause: error });
  }
  if (!isObject(value) || value.format !== 'igra-presets' || value.version !== 1)
    throw new Error('Unsupported presets document format or version');
  if (value.sketch !== sketch) throw new Error('Presets document belongs to a different sketch');
  if (!isObject(value.presets)) throw new Error('presets must be an object');
  if (Object.hasOwn(value, 'settings')) throw new Error('Presets document must not contain settings');
  return createPresetsDocument(sketch, baseline, value.presets);
}
