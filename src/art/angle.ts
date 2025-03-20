import { Vector } from './vector.js';

export class Angle {
  constructor(rad: number) {
    this._rad = rad;
    this._deg = Angle.radToDeg(rad);
  }

  shift(angle: number): Angle {
    return Angle.fromDegrees(this._deg + angle);
  }

  private _rad: number;
  private _deg: number;

  get radians() {
    return this._rad;
  }

  set radians(rad: number) {
    this._rad = rad;
    this._deg = Angle.radToDeg(rad);
  }

  get degrees() {
    return this._deg;
  }

  set degrees(deg: number) {
    this._deg = deg;
    this._rad = Angle.degToRad(deg);
  }

  add(degrees: number): Angle {
    return Angle.fromDegrees(this._deg + degrees);
  }

  subtract(degrees: number): Angle {
    return Angle.fromDegrees(this._deg - degrees);
  }

  static resolve(angle: number | Angle): Angle {
    if (!angle) return null;

    return angle instanceof Angle ? angle : Angle.fromDegrees(angle);
  }

  static fromRad(rad: number) {
    return new Angle(rad);
  }

  static fromDegrees(deg: number) {
    return new Angle(Angle.degToRad(deg));
  }

  offset(distance: number, from?: Vector): Vector {
    if (distance == 0) return new Vector(0, 0);

    from = from ?? new Vector();

    const offsetX = distance * Math.cos(this._rad);
    const offsetY = distance * Math.sin(this._rad);

    return new Vector(from.x + offsetX, from.y + offsetY);
  }

  offset2(distance: number) {
    return new Vector(
      distance * Math.cos(this._rad),
      distance * Math.sin(this._rad),
    );
  }

  static betweenVectors(origin: Vector, point: Vector): Angle {
    let angle = Math.atan2(point.y - origin.y, point.x - origin.x);

    if (angle < 0) angle += 2 * Math.PI;

    return new Angle(angle);
  }

  static radToDeg(rad: number): number {
    return rad * (180 / Math.PI);
  }

  static degToRad(deg: number): number {
    return (deg % 360) * (Math.PI / 180);
  }
}
