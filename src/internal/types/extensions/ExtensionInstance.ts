import { Disposable } from '@core/types/Disposable.js';

export interface ExtensionInstance extends Disposable {
  name?: string;
}
