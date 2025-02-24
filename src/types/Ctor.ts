export type Ctor<T extends object = any> = new (...args: any[]) => T;
export type PropsCtor<T extends object = any> = new (props: Partial<T>) => T;
