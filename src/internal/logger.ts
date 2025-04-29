import { PACKAGE } from '@igrajs/core/const.js';
import _ from 'lodash';
import { overrideConsole } from './console.js';

// BROWSER LOGGER

const style = {
  logo: 'color: #9b4dca',
  warn: 'color: #f0ad4e',
  warnOnce: 'color: #f0ad4e',
  error: 'color: #d9534f',
};
export const logo = `IGRA (v${PACKAGE.version})`;
const filters = [
  'gl_context',
  '[canvas-sketch] Could not recognize the setting',
  'Tone.js v'
];

// Override console functions - filter out messages if not error
overrideConsole((console, level, msg, ...optionalParams) => {
  if (level != 'error' && (!msg || !filter(msg))) return;

  console[level](msg ?? '', ...optionalParams);
});

export const logger = {
  log: log('info'),
  info: log('info'),
  warn: log('warn'),
  error: log('error'),
  warnOnce: log('warnOnce'),
};

function filter(msg: string) {
  return !filters.some((filter) => msg?.includes(filter));
}

function log(level: string) {
  return (msg: string) => {
    console[level](
      `%c${logo} %c${msg.replaceAll('  ', '')}`,
      style.logo,
      style[level],
    );
  };
}

export default logger;
