//@ts-nocheck
import packageJson from '../package.json' with { type: 'json' };

export const PACKAGE = packageJson;
export const IGRA_ASSETS = '_igra';
export const IGRA_WORKLETS = `${IGRA_ASSETS}/worklets`;
