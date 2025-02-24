export class Bounce {
  constructor(min = 0, max = 100, jump = 1, every = 1, value = 0, dir = 1) {
    this.value = value;
    this.min = min;
    this.max = max;
    this.every = every;
    this.jump = jump;
    this.dir = dir;
  }

  value: number;
  min: number;
  max: number;
  jump: number;
  every: number;
  dir: number;

  private _counter = 0;
  go() {
    if (this._counter++ == this.every) this._counter = 0;
    else return this.value;

    if (this.value <= this.min) this.dir = 1;
    if (this.value >= this.max) this.dir = -1;

    this.value = this.value + this.jump * this.dir;

    return this.value;
  }
}

export function every(n: number, fn: () => void) {
  let counter = 0;
  return () => {
    if (counter++ == n) {
      counter = 0;
      fn();
    }
  };
}
