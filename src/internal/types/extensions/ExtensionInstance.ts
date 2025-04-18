import { Disposable } from '@igrajs/core/types/Disposable.js';
import { ExtensionOptions } from './ExtensionOptions.js';

export interface ExtensionInstance<TOptions extends ExtensionOptions>
  extends Disposable {
  name?: string;
  options?: TOptions;
}
