import './extensions/index.js';

export type MatchPredicate = (
  pattern: string | [string] | [string, any],
) => boolean;

export function matchFromArray(
  value: string,
  mode: 'start' | 'end' | 'wild' | 'exact',
) {
  return (pattern: string | [string] | [string, any]) => {
    if (Array.isArray(pattern)) pattern = pattern[0];

    const regex = pattern.toWildcardRegExp(mode);

    return regex.test(value);
  };
}

export function matchInArray(
  pattern: string,
  mode: 'start' | 'end' | 'wild' | 'exact',
) {
  const regex = pattern.toWildcardRegExp(mode);

  return (path: string | [string] | [string, any]) => {
    if (Array.isArray(path)) path = path[0];

    return regex.test(path);
  };
}
