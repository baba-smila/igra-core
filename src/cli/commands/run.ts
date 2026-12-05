import { InlineConfig } from '#config/index';
import { CAC } from 'cac';
import { createCLIInput } from '../utils.js';
import { cliCommandsMap } from '../../execute/actions.js';

/**
 * Create a run command for the CLI. (dev, run, raw)
 *
 * @param cli
 * @param command
 * @param desc
 */
export function createRunCommand(cli: CAC, command: string, desc: string) {
  cli
    .command(`${command} [sketch]`, desc)
    .example(
      `igra ${command} mySketch [options]
        Specify a sketch to serve as the main sketch in the index of the server`,
    )
    .example(
      `igra ${command} [options]
        First sketch loaded will be used as the main sketch in the index of the server
        `,
    )
    .withCommonOptions()
    .withCommonExecuteOptions()
    .option('--port <port>', `Port to run on (default: ${InlineConfig.port})`, {
      default: InlineConfig.port,
    })
    .option('--strictPort', 'Exit if port is already in use (default: false)', {
      default: false,
    })
    .option('--host <host>', 'Host to run on (default: localhost)', {
      default: 'localhost',
    })
    .option('--base <path>', 'Public URL base path (default: /)', {
      default: '/',
    })
    .option('--open', 'Open browser on startup (default: true)', {
      default: false,
    })
    //.option('--noDev', "Ignore dev mode even if it's igra's development environment")
    .action(async (...args: any[]) => {
      const input = createCLIInput(...args);

      await cliCommandsMap[command](command, input);
    });
}
