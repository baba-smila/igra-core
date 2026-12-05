import { createLogger, Logger as _Logger, LogOptions } from 'vite';
import { overrideConsole } from '@igrajs/core/internal/console.js';
import { logo as _logo } from '@igrajs/core/internal/logger.js';
import chalk from 'chalk';

// NODE AND VITE LOGGER

type Logger = _Logger & {
  fullError(error: any): any;
  log(msg: string, options?: LogOptions): void;
};

export const loggerStyle = {
  logo: chalk.green,
  reset: chalk.reset,
  warn: chalk.yellow,
  warnOnce: chalk.yellow,
  error: chalk.red,
  info: chalk.white,
  log: chalk.white,
  bold: chalk.bold,
  link: chalk.green,
};
const logo = `${loggerStyle.logo(loggerStyle.bold(_logo))}${loggerStyle.reset()}`;

function stylize(msg: string, level: string) {
  return `${logo}  ${loggerStyle[level](msg.replaceAll('  ', ''))}`;
}

const remove = [/.*vite.*/, /.*\(client\).*/, /.*\d{2}:\d{2}:\d{2}.*/, /.*(AM|PM).*/];

const actualConsole = overrideConsole((console, level, msg, ...optionalParams) => {
  if (!filter(msg)) return;

  if (msg == '\x1b[0m') msg = '';
  if (!msg) actualConsole.log('');
  else {
    msg = msg
      .split(' ')
      .filter((l) => !remove.some((r) => l.match(r)))
      .join(' ');

    msg = replacements(msg);

    console[level](stylize(msg, level), ...optionalParams);
  }
});

// Actual vite logger
export const actualLogger = createLogger();

// Custom logger
export const logger = createLogger() as Logger;

// LOW: Creative coding in logs

const prevent = [
  'Use of eval',
  'vite-plugin-virtual-mpa',
  'Re-optimizing',
  'optimized',
  "didn't resolve at build time",
  'has been externalized for browser',
  '[PLUGIN_TIMINGS]',
  '[optimizer]',
  'Internal server error',
];
function filter(msg: string) {
  return !prevent.some((filter) => msg?.toString().includes(filter));
}

const replace = {
  'page reload': 'Reloading',
  vite: 'igra',
  'building client environment for development...': 'Building project...',
  'built in': 'Built in',
};

function replacements(msg: string) {
  for (const [r, w] of Object.entries(replace)) msg = msg.toString().replaceAll(r, w);
  return msg;
}

logger.info = log('info');
logger.log = log('info');
logger.warn = log('warn');
logger.error = log('error');
logger.warnOnce = log('warnOnce');
logger.fullError = (error: any) => {
  return logFullError(error);
};

function log(level: string) {
  return (msg: any, options?: LogOptions) => {
    actualLogger[level](msg, options);
  };
}

function logFullError(error: any) {
  if (typeof error == 'string') logger.error(error);
  else if (typeof error == 'object') {
    if (error?.message) logger.error(error.message);
    if (error?.stack) {
      console.log('');
      console.error(error.stack);
      console.log('');
    }
    if (error?.cause) logFullError(error.cause);
  }

  return error;
}
