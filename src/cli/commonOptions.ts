import { Command } from 'cac';

declare module 'cac' {
  interface Command {
    withCommonOptions(): Command;
    withCommonExecuteOptions(): Command;
    withCommandCreateOptions(): Command;
  }
}

Command.prototype.withCommonOptions = function () {
  return this.option('--root <path>', 'Root directory (default: current folder)', {
    default: '.',
  });
};

Command.prototype.withCommandCreateOptions = function () {
  return this.option('--language <language>', 'Language to generate: ts or js')
    .option('--template <template>', 'Template id to use')
    .option('--ide <ide>', 'Project editor: vscode, cursor, windsurf, jetbrains, or none')
    .option('--install', 'Install project dependencies after creation');
};

Command.prototype.withCommonExecuteOptions = function () {
  return this.option('-m, --mode <mode>', 'Mode to run the project in (default: development)', {
    default: 'development',
  })
    .option('-c, --config <path>', 'Path to config file (default: igra.config.{ts,js,json})')
    .option('-l, --logLevel <level>', 'Log level (default: all)', {
      default: 'all',
    })
    .option(
      '--no-ui',
      'Removes UI completely, leaving the sketches intact, for use in headless environments (default: false)',
      { default: false },
    );
};
