import { IgraConfig } from './types';
import react from '@vitejs/plugin-react';

export const IGRA_DEFAULTS: IgraConfig = {
  plugins: [react()],
  server: {
    port: 1337,
  },
  define: {
    __BUILD: 'true',
  },
};
