import { createLogger, LogOptions } from 'vite';
import { overrideConsole } from '@igrajs/core/internal/console.js';
import { logo as _logo } from '@igrajs/core/internal/logger.js';

// NODE AND VITE LOGGER

const style = {
  logo: '\x1b[38;5;154m',
  reset: '\x1b[0m',
  warn: '\x1b[38;5;220m',
  warnOnce: '\x1b[38;5;220m',
  error: '\x1b[38;5;196m',
  info: '\x1b[0m',
  bold: '\x1b[1m',
};
const logo = `${style.logo}${style.bold}${_logo}${style.reset}`;

// Actual vite logger
const actualLogger = createLogger();

// Custom logger
export const logger = createLogger();

const filters = [
  'Use of eval',
  'vite-plugin-virtual-mpa',
  'Re-optimizing',
  'optimized',
];
const remove = [/vite (v[\.0-9]+) /g, '[vite]', '(client)'];
const replace = {
  'page reload': '⟳ ',
  '➜': '➜ ',
  vite: 'igra',
};

export const onConsoleMessage = overrideConsole(
  (console, level, msg, ...optionalParams) => {
    if (!filter(msg)) return;

    if (msg) {
      msg = cleanMessage(msg);
      if (level != 'error') msg = replacements(msg);
    }

    console[level](msg, ...optionalParams);
  },
);

logger.info = log('info');
logger.warn = log('warn');
logger.error = log('error');
logger.warnOnce = log('warnOnce');

function log(level: string) {
  return (msg: any, options?: LogOptions) => {
    actualLogger[level](stylize(msg, level), options);
  };
}

function stylize(msg: string, level: string) {
  return `${logo}  ${style[level]}${msg.replaceAll('  ', '')}`;
}

function replacements(msg: string) {
  for (const [r, w] of Object.entries(replace)) msg = msg.replaceAll(r, w);
  return msg;
}

function cleanMessage(msg: string) {
  for (const r of remove) msg = msg.replaceAll(r, '');
  return msg;
}

function filter(msg: string) {
  return !filters.some((filter) => msg?.includes(filter));
}
