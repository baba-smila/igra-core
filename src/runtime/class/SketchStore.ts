import { Sketch } from '@igrajs/core/types/sketch/Sketch.js';
import { SketchSettings } from '@igrajs/core/types/sketch/SketchSettings.js';
import { uniqueNamesGenerator, adjectives, colors, animals } from 'unique-names-generator';
import _, { capitalize } from 'lodash';

const KEYS = {
  settings: 'settings',
  originalSettings: 'originalSettings',
  sketch: 'sketch',
  name: 'name',
};

export class SketchStore<TSettings extends SketchSettings> {
  constructor(private _settings: TSettings) {
    if (!_settings.name) {
      _settings.name =
        this.name ??
        capitalize(
          uniqueNamesGenerator({
            dictionaries: [['adjective', 'color', 'animal']],
            separator: ' ',
            style: 'capital',
          }),
        );
      this.name = _settings.name;
    }
  }

  get sketch() {
    let sketch: Sketch<TSettings> = this.get(KEYS.sketch);

    if (!sketch) {
      sketch = {
        id: this.generateId(),
        nickname: '',
      } as Sketch<TSettings>;

      this.set(KEYS.sketch, sketch);

      return sketch;
    }

    return sketch;
  }

  set sketch(value: Sketch<TSettings>) {
    const sketch = _.cloneDeep(value);

    // Save only the necessary data
    delete sketch.options;
    delete sketch.settings;

    this.set(KEYS.sketch, value);
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  get name(): string {
    return this.get<string>(KEYS.name, true);
  }

  set name(value: string) {
    this.set(KEYS.name, value, true);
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

  private prepareKey(key: string): string {
    return `${this._settings.name}|${key}`;
  }

  private set<T>(key: string, value: T, global = false): void {
    sessionStorage.setItem(global ? key : this.prepareKey(key), JSON.stringify(value));
  }

  private get<T>(key: string, global = false): T {
    const value = sessionStorage.getItem(global ? key : this.prepareKey(key));

    return value ? (JSON.parse(value) as T) : undefined;
  }
}
