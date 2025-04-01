export interface Disposable {
  dispose(): any | void | Promise<void>;
}
