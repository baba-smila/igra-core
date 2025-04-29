import './extensions/index.js';

export type MatchPredicate = (
  pattern: string | [string] | [string, any],
) => boolean;

export type MatchType = 'start' | 'end' | 'wild' | 'exact';

export function someMatch(
  arr: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return arr.some(matchFromArray(pattern, type));
}

export function filterMatch(
  arr: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return arr.filter(matchFromArray(pattern, type));
}

export function findMatch(
  arr: string[],
  pattern: string,
  type: MatchType = 'exact',
) {
  return arr.find(matchFromArray(pattern, type));
}

export function matchFromArray(value: string, type: MatchType = 'exact') {
  return (pattern: string | [string] | [string, any]) => {
    if (Array.isArray(pattern)) pattern = pattern[0];

    const regex = stringToWildcardRegExp(pattern, type);

    return regex.test(value);
  };
}

export function matchInArray(pattern: string, type: MatchType = 'exact') {
  const regex = stringToWildcardRegExp(pattern, type);

  return (path: string | [string] | [string, any]) => {
    if (Array.isArray(path)) path = path[0];

    return regex.test(path);
  };
}

export function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function stringToWildcardRegExp(str: string, type: MatchType = 'exact') {
  return new RegExp(
    // Wild mode: Add .* to the beginning unless ^ is already there
    // Start mode: Add .* to the end unless $ is already there
    // Wild mode: Add .* to both the beginning and end
    // Exact mode: Add ^ to the beginning and $ to the end
    (type.in('end', 'wild') && !str.startsWith('^') ? '.*' : '^') +
      str.replace(/[.+?{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') +
      (type.in('start', 'wild') && !str.endsWith('^') ? '.*' : '$'),
  );
}
