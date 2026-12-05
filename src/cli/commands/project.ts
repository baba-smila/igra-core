import { cliCommandsMap } from '#execute/actions.js';
import { CAC } from 'cac';
import { createCLIInput } from '../utils.js';
import '../commonOptions.js';

export function createProjectCommand(cli: CAC, command: string, desc: string) {
  cli
    .command(`${command} [sketch]`, desc)
    .usage(`${command} [sketch] [options]`)
    .withCommonOptions()
    .action(async (...args: any[]) => {
      const input = createCLIInput(...args);

      await cliCommandsMap[command](command, input);
    });
}
