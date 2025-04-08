import { Angle } from './Angle.js';
import { lerp, LerpEasing } from './lerp.js';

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

  lerp(target: Vector, percent: number, easing?: LerpEasing): Vector {
    const x = lerp(this.x, target.x, percent, easing);
    const y = lerp(this.y, target.y, percent, easing);

    let z: number;
    if (this.z) z = lerp(this.z, target.z, percent, easing);

    return new Vector(x, y, z);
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
