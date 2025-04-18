import { PropsCtor } from '@igrajs/core/types/index.js';

const _primitiveTypes: Record<string, PropsCtor<Primitive>> = {};

// LOW: Primitive should only be used for serializable data - consider creating a separate class for the inheritors
export abstract class Primitive {
  // constructor() {
  //   this.__primitive = this.constructor.name;
  // }

  __primitive: string;
}

export function registerPrimitiveType(ctor: PropsCtor<Primitive>) {
  _primitiveTypes[ctor.name] = ctor;
}

export function constructPrimitiveType<T extends object>(
  data: Primitive,
  props: Partial<T>,
): T {
  const ctor = _primitiveTypes[data.__primitive];

  if (!ctor) throw new Error(`Primitive type '${data.__primitive}' not found`);

  return new ctor(props) as T;
}
