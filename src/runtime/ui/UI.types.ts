export type MessageType = 'success' | 'info' | 'warning' | 'error';

export interface UIMessage {
  id: string;
  message: string;
  type: MessageType;
}

export interface MessageBridge {
  show: (message: UIMessage) => void;
  hide: (id: string) => void;
  subscribe: (listener: (messages: UIMessage[]) => void) => () => void;
}

export interface ShellState {
  name: string;
  width: number;
  height: number;
  ready: boolean;
  busy: boolean;
  failed: boolean;
  animated: boolean;
  settingsOpen: boolean;
  hasSettings: boolean;
  messages: UIMessage[];
  playing: boolean;
  recording: boolean;
  presets: string[];
  canUndo: boolean;
  canRedo: boolean;
  fps: number | null;
  fpsHistory: (number | null)[];
  targetFps: number | null;
}
