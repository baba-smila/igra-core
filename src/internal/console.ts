import { Subject } from 'rxjs';

// Function to override the console methods
// and return a subject to listen to console messages
export function overrideConsole(
  callback: (
    console: Console,
    level: string,
    msg: string,
    ...optionalParams: any[]
  ) => void,
) {
  // Subscribable subject to listen to console messages
  const subject = new Subject<string>();

  // Save the actual console methods
  const actualConsole = Object.assign({}, console);

  // Generic function to log messages of different levels
  function consoleLog(level: string) {
    return (msg: string, ...optionalParams: any[]) => {
      msg = msg?.toString() ?? '';
      callback(actualConsole, level, `${msg}\x1b[0m`, ...optionalParams);

      subject.next(msg);
    };
  }

  // Override the console methods
  console.log = consoleLog('log');
  console.info = consoleLog('info');
  console.warn = consoleLog('warn');
  console.error = consoleLog('error');
  console.debug = consoleLog('debug');

  // Return the subject to listen to console messages
  return subject;
}
