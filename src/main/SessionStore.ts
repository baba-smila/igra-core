import { Sketch } from '@core/types/sketch/Sketch.js';
import { SketchSettings } from '@core/types/sketch/SketchSettings.js';
import _ from 'lodash';

const KEYS = {
  settings: 'settings',
  originalSettings: 'originSettings',
  id: 'id',
  nickname: 'nickname',
};

export class SessionStore<TSettings extends SketchSettings> {
  constructor(private name: string) {}

  get id() {
    const id: string = this.get(KEYS.id);

    if (!id) {
      // const newId = _.uniqueId();
      const newId = Math.random().toString(36).substring(2, 15);
      this.set(KEYS.id, newId);

      return newId;
    }

    return id;
  }

  get nickname() {
    return this.get<string>(KEYS.nickname) ?? '';
  }

  set nickname(value: string) {
    this.set(KEYS.nickname, value);
  }

  get sketch(): Sketch {
    return {
      id: this.id,
      nickname: this.nickname,
    } as any;
  }

  set sketch(value: Sketch) {
    this.nickname = value.nickname;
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
