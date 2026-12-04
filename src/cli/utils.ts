import { CLIInput } from './types.js';

export function createCLIInput(...args: any[]): CLIInput {
  const options = args.splice(-1)[0] || {};

  delete options['--'];

  return {
    flags: options,
    args: cleanArray(args),
  };
}

// Clean any null or undefined values from an array
function cleanArray(arr: any[]): any[] {
  return arr.filter((item) => item !== null && item !== undefined);
}
