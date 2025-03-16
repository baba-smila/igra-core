import { createLogger, LogOptions } from 'vite';
import { PACKAGE } from '@core/const.js';
import _ from 'lodash';

// TODO: Finish logger and custom messages
const colors = {
  logo: '\x1b[38;5;154m',
  reset: '\x1b[0m',
  warn: '\x1b[38;5;220m',
  warnOnce: '\x1b[38;5;220m',
  error: '\x1b[38;5;196m',
  info: '\x1b[38;5;111m',
};
const logo = `${colors.logo}IGRA (v${PACKAGE.version})`;
const logger = createLogger();
const customLogger = createLogger();

const filters = ['Use of eval', 'vite-plugin-virtual-mpa'];
const remove = [/vite (v[\.0-9]+) /g, '[vite]', '(client)'];
const replace = {
  'page reload': '⟳ ',
  '➜': '➜ ',
  vite: 'igra',
};

customLogger.info = log('info');
customLogger.warn = log('warn');
customLogger.error = log('error');
customLogger.warnOnce = log('warnOnce');

function style(msg: string, level: string) {
  return `${logo}  ${colors[level]}${msg.replaceAll('  ', '')}`;
}

function replacements(msg: string) {
  for (const [r, w] of Object.entries(replace)) msg = msg.replaceAll(r, w);
  // msg = msg.replaceAll(/\\x1b[/g, '');
  return msg;
}

function cleanMessage(msg: string) {
  for (const r of remove) msg = msg.replaceAll(r, '');
  return msg;
}

function filter(msg: string) {
  return !filters.some((filter) => msg?.includes(filter));
}

function log(level: string) {
  return (msg: string, options?: LogOptions) => {
    logger[level](style(msg, level), options);
  };
}

// Override console functions - filter out messages that do not go through the logger
const _console = Object.assign({}, console);
function consoleLog(level: string) {
  return (msg: string, ...optionalParams: any[]) => {
    if (!filter(msg)) return;

    if (msg) {
      msg = cleanMessage(msg);
      if (level != 'error') msg = replacements(msg);
    }

    _console[level](msg ?? '', ...optionalParams);
  };
}

console.log = consoleLog('log');
console.info = consoleLog('info');
console.warn = consoleLog('warn');
console.error = consoleLog('error');
console.debug = consoleLog('debug');

export default customLogger;
