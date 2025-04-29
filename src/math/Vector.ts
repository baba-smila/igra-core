import { Angle } from './Angle.js';
import { lerp, LerpEasing } from './lerp.js';

export type VectorParam =
  | Vector
  | number
  | [number, number]
  | [number, number, number]
  | {
      x?: number;
      y?: number;
      z?: number;
    };

export class Vector /* extends Primitive*/ {
  // constructor();
  // constructor(props: Partial<Vector>);
  // constructor(x?: number, y?: number);
  // constructor(...args: any[]) {
  //   //super();

  //   switch (args.length) {
  //     case 0:
  //       this.x = 0;
  //       this.y = 0;
  //       break;
  //     case 1:
  //       Object.assign(this, args[0]);
  //       break;
  //     case 2:
  //       const [x = 0, y = 0] = args;

  //       this.x = x.twoDecimals();
  //       this.y = y.twoDecimals();
  //       break;
  //   }
  // }

  constructor(x: number = 0, y: number = 0, z?: number) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  x: number;
  y: number;
  z?: number;

  static resolve(param: VectorParam): Vector {
    if (!param) return new Vector();

    if (param instanceof Vector) return param;
    if (typeof param === 'number') return new Vector(param, param);
    if (typeof param === 'object') {
      if (Array.isArray(param)) return new Vector(param[0], param[1], param[2]);

      return new Vector(param.x ?? 0, param.y ?? 0, param.z);
    }

    return new Vector();
  }

  add(add: number): Vector;
  add(vector: Vector): Vector;
  add(arg: number | Vector) {
    if (typeof arg === 'number') {
      return new Vector(this.x + arg, this.y + arg);
    }

    return new Vector(this.x + arg.x, this.y + arg.y);
  }

  subtract(subtract: number): Vector;
  subtract(vector: Vector): Vector;
  subtract(arg: number | Vector) {
    if (typeof arg === 'number') {
      return new Vector(this.x - arg, this.y - arg);
    }

    return new Vector(this.x - arg.x, this.y - arg.y);
  }

  distanceWith(point: Vector) {
    const distX = this.x - point.x;
    const distY = this.y - point.y;

    return Math.sqrt(distX * distX + distY * distY);
  }

  angleWith(point: Vector): Angle {
    return Angle.betweenVectors(this, point);
  }

  angleWithOrigin(): Angle {
    return this.angleWith(new Vector());
  }

  mirror(width: number, height: number) {
    return new Vector(width - this.x, height - this.y);
  }

  // lerp(target: Vector, amount: number): Vector {
  //   const x = this.x + (target.x - this.x) * amount;
  //   const y = this.y + (target.y - this.y) * amount;

  //   let z: number;
  //   if (this.z) z = this.z + (target.z - this.z) * amount;

  //   return new Vector(x, y, z);
  // }

  lerp(target: Vector, progress: number, easing?: LerpEasing): Vector {
    return new Vector(
      this.x.lerp(target.x, progress, easing),
      this.y.lerp(target.y, progress, easing),
      typeof this.z == 'number' || typeof target.z == 'number'
        ? (this.z ?? 0).lerp(target.z ?? 0, progress, easing)
        : 0,
    );
  }

  get p5() {
    return [this.x, this.y];
  }

  static random(
    width: number,
    height: number,
    existingPoint: Vector[] = [],
  ): Vector {
    let x: number, y: number;
    let isUnique: boolean = false;

    while (!isUnique) {
      x = Math.random() * width;
      y = Math.random() * height;

      isUnique = true;
      for (const point of existingPoint) {
        const distance = Math.sqrt((x - point.x) ** 2 + (y - point.y) ** 2);
        if (distance < 100) {
          isUnique = false;
          break;
        }
      }
    }

    return new Vector(x, y);
  }
}

// registerPrimitiveType(Vector);
