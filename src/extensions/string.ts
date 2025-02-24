declare global {
  interface String {
    in(...values: string[]): boolean;
    singularize(): string;
    escapeRegExp(): string;
    toWildcardRegExp(mode: 'start' | 'end' | 'any' | 'exact'): RegExp;
    replaceIllegalFileChars(spaceChar?: string): string;
  }
}

String.prototype.replaceIllegalFileChars = function (
  this: string,
  spaceChar = '_',
) {
  return this.replaceAll(' ', spaceChar).replace(/([^a-z0-9\.\-_\s]+)/gi, '');
};

String.prototype.in = function (this: string, ...values: string[]) {
  return values.includes(this);
};

String.prototype.singularize = function (this: string) {
  const endings = {
    ves: 'fe',
    ies: 'y',
    i: 'us',
    zes: 'ze',
    ses: 's',
    es: 'e',
    s: '',
  };

  return this.replace(
    new RegExp(`(${Object.keys(endings).join('|')})$`),
    (r) => endings[r],
  );
};

String.prototype.escapeRegExp = function (this: string) {
  return this.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

String.prototype.toWildcardRegExp = function (
  this: string,
  mode: 'start' | 'end' | 'any' | 'exact' = 'exact',
) {
  return new RegExp(
    // End mode: Add .* to the beginning unless ^ is already there
    // Start mode: Add .* to the end unless $ is already there
    // Any mode: Add .* to both the beginning and end
    // Exact mode: Add ^ to the beginning and $ to the end
    (mode.in('end', 'any') && !this.startsWith('^') ? '.*' : '^') +
      this.replace(/[.+?{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') +
      (mode.in('start', 'any') && !this.endsWith('^') ? '.*' : '$'),
  );
};

export {};
