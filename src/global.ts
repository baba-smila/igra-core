declare const ASSETS: any;

if (typeof ASSETS === 'undefined') {
  if (typeof window !== 'undefined') window['ASSETS'] = {};
}
