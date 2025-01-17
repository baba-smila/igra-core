import { IgraConfig } from './types.js';
import react from '@vitejs/plugin-react';
import { loadSketchRoutes } from './loadSketchRoutes.js';
import tsconfigPaths from './tsconfigPaths/index.js';

export const IGRA_DEFAULTS = () =>
  ({
    plugins: [
      react(),
      tsconfigPaths({
        // transform: (id, importer) => {
        //   console.log(`${id} ${importer}`);
        //   return { id, importer };
        // },
      }),
    ],
    build: {
      rollupOptions: {
        input: loadSketchRoutes(),
      },
    },
    server: {
      port: 1337,
    },
    define: {
      __BUILD: 'true',
    },
  }) as IgraConfig;
