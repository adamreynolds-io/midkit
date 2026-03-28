import chalk from 'chalk';

export function info(msg: string): void {
  console.log(chalk.blue('i'), msg);
}

export function step(msg: string): void {
  console.log(chalk.gray('  '), msg);
}

export function success(msg: string): void {
  console.log(chalk.green('✓'), msg);
}

export function error(msg: string): void {
  console.error(chalk.red('✗'), msg);
}

export function warn(msg: string): void {
  console.warn(chalk.yellow('!'), msg);
}

export function debug(msg: string): void {
  if (process.env['MIDKIT_DEBUG']) {
    console.log(chalk.dim(`  [debug] ${msg}`));
  }
}
