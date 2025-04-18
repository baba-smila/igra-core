declare global {
  interface String {
    in(...values: string[]): boolean;
    singularize(): string;
  }
}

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

export {};
