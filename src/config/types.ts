import { UserConfig } from 'vite';

export type IgraConfig = UserConfig & {
  backendPort?: number;
};
