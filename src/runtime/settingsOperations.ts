import _ from 'lodash';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return _.isPlainObject(value);
}

/** Replaces JSON-compatible settings while keeping existing object and array references where possible. */
export function replaceSettings(
  target: Record<string, unknown>,
  source: Record<string, unknown>,
): void {
  for (const key of Object.keys(target)) {
    if (!Object.hasOwn(source, key)) delete target[key];
  }
  for (const [key, value] of Object.entries(source)) {
    const current = target[key];
    if (isPlainObject(current) && isPlainObject(value)) {
      replaceSettings(current, value);
    } else if (Array.isArray(current) && Array.isArray(value)) {
      current.splice(0, current.length, ..._.cloneDeep(value));
    } else {
      target[key] = _.cloneDeep(value);
    }
  }
}

/** Applies a partial preset, replacing arrays rather than merging their elements. */
export function mergeSettings<T extends object>(baseline: T, partial: object): T {
  return _.mergeWith(_.cloneDeep(baseline), partial, (_current, value) =>
    Array.isArray(value) ? _.cloneDeep(value) : undefined,
  );
}

export function changedSettingsPaths(before: object, after: object): string[] {
  const paths: string[] = [];
  function visit(left: unknown, right: unknown, path: string) {
    if (_.isEqual(left, right)) return;
    if (isPlainObject(left) && isPlainObject(right)) {
      for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
        visit(left[key], right[key], path ? `${path}.${key}` : key);
      }
    } else {
      paths.push(path);
    }
  }
  visit(before, after, '');
  return paths;
}
