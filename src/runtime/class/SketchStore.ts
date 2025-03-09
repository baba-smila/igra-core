import { Sketch } from '@core/types/sketch/Sketch.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import _ from 'lodash';

const KEYS = {
  settings: 'settings',
  originalSettings: 'originSettings',
  id: 'id',
  nickname: 'nickname',
  sketch: 'sketch',
};

export class SketchStore<TSettings extends SketchSettings> {
  constructor(private name: string) {}

  get sketch() {
    let sketch: Sketch<TSettings> = this.get(KEYS.sketch);

    if (!sketch) {
      sketch = {
        id: this.generateId(),
        nickname: this.get<string>(KEYS.nickname) ?? '',
        settings: this.settings,
      } as Sketch<TSettings>;

      this.set(KEYS.sketch, sketch);

      return sketch;
    }

    return sketch;
  }

  set sketch(value: Sketch<TSettings>) {
    const sketch = _.cloneDeep(value);

    // Remove options from the sketch object
    // Those are technical hard coded options that should not be saved
    delete sketch.options;

    this.set(KEYS.sketch, value);
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  get settings(): TSettings {
    return this.get<TSettings>(KEYS.settings);
  }

  set settings(value: TSettings) {
    this.set(KEYS.settings, value);
  }

  get originalSettings(): TSettings {
    return this.get<TSettings>(KEYS.originalSettings);
  }

  set originalSettings(value: TSettings) {
    this.set(KEYS.originalSettings, value);
  }

  private key(key: string): string {
    return `${this.name}|${key}`;
  }

  private set<T>(key: string, value: T): void {
    sessionStorage.setItem(this.key(key), JSON.stringify(value));
  }

  private get<T>(key: string): T {
    const value = sessionStorage.getItem(this.key(key));

    return value ? (JSON.parse(value) as T) : undefined;
  }
}
