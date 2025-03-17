import { PACKAGE } from '@core/const.js';
import _ from 'lodash';

// BROWSER LOGGER

const style = {
  logo: 'color: #9b4dca',
  warn: 'color: #f0ad4e',
  warnOnce: 'color: #f0ad4e',
  error: 'color: #d9534f',
};
const logo = `IGRA (v${PACKAGE.version})`;

const filters = ['gl_context', 'Tone'];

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
    _console[level](
      `%c${logo} %c${msg.replaceAll('  ', '')}`,
      style.logo,
      style[level],
    );
  };
}

// Override console functions - filter out messages that do not go through the logger
const _console = Object.assign({}, console);
function consoleLog(level: string) {
  return (msg: string, ...optionalParams: any[]) => {
    if (level != 'error' && (!msg || !filter(msg))) return;

    _console[level](msg ?? '', ...optionalParams);
  };
}

console.log = consoleLog('log');
console.info = consoleLog('info');
console.warn = consoleLog('warn');
console.error = consoleLog('error');
console.debug = consoleLog('debug');

// window.addEventListener('error', function (e) {
//   e.preventDefault();
//   return false;
// });

// window.addEventListener('unhandledrejection', function (e) {
//   e.preventDefault();
// });

export default logger;
