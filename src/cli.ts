#!/usr/bin/env node

import { Command } from 'commander';
import { resolveConfig } from './config.js';
import type { CliFlags } from './config.js';
import { checkDocker } from './docker/executor.js';
import { deployCommand } from './commands/deploy.js';
import { callCommand } from './commands/call.js';
import { stateCommand } from './commands/state.js';
import { walletCommand } from './commands/wallet.js';
import { scriptCommand } from './commands/script.js';
import * as log from './log.js';

const program = new Command();

program
  .name('midkit')
  .description(
    'Developer CLI for deploying and interacting with ' +
      'smart contracts on the Midnight network.',
  )
  .version('0.1.0');

// Global options
function addGlobalOptions(cmd: Command): Command {
  return cmd
    .option('--seed <hex>', 'Wallet seed (or set MIDKIT_SEED)')
    .option('--network <name>', 'Network profile (default: local)')
    .option('--node-url <url>', 'Node WebSocket URL')
    .option('--proof-server <url>', 'Remote proof server URL')
    .option('--fetch-cache <config>', 'Fetch cache: inmemory, redb:<file>, postgres://<url>')
    .option('--image <image>', 'Toolkit Docker image')
    .option('--contract-config <path>', 'Container path to contract.config.ts')
    .option('--docker-node <name>', 'Docker container name of the node (for local networking)');
}

function extractFlags(opts: Record<string, unknown>): CliFlags {
  return {
    seed: opts['seed'] as string | undefined,
    network: opts['network'] as string | undefined,
    nodeUrl: opts['nodeUrl'] as string | undefined,
    proofServer: opts['proofServer'] as string | undefined,
    fetchCache: opts['fetchCache'] as string | undefined,
    image: opts['image'] as string | undefined,
    contractConfig: opts['contractConfig'] as string | undefined,
    dockerNodeContainer: opts['dockerNode'] as string | undefined,
  };
}

async function withConfig(
  opts: Record<string, unknown>,
  fn: (config: Awaited<ReturnType<typeof resolveConfig>>) => Promise<void>,
): Promise<void> {
  try {
    await checkDocker();
    const config = await resolveConfig(extractFlags(opts));
    await fn(config);
  } catch (err) {
    log.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}

// --- deploy ---
addGlobalOptions(
  program
    .command('deploy')
    .description('Deploy a smart contract to the Midnight network')
    .argument('<contractDir>', 'Path to compiled contract directory')
    .argument('[args...]', 'Constructor arguments'),
).action(
  async (
    contractDir: string,
    args: string[],
    opts: Record<string, unknown>,
  ) => {
    await withConfig(opts, (config) =>
      deployCommand(contractDir, args, config),
    );
  },
);

// --- call ---
addGlobalOptions(
  program
    .command('call')
    .description('Call a circuit on a deployed contract')
    .argument('<address>', 'Contract address (or short prefix)')
    .argument('<circuit>', 'Circuit name')
    .argument('[args...]', 'Circuit arguments'),
).action(
  async (
    address: string,
    circuit: string,
    args: string[],
    opts: Record<string, unknown>,
  ) => {
    await withConfig(opts, (config) =>
      callCommand(address, circuit, args, config),
    );
  },
);

// --- state ---
addGlobalOptions(
  program
    .command('state')
    .description('Fetch contract state from the chain')
    .argument('<address>', 'Contract address (or short prefix)')
    .option('-o, --dest-file <path>', 'Save state to file'),
).action(
  async (
    address: string,
    opts: Record<string, unknown>,
  ) => {
    await withConfig(opts, (config) =>
      stateCommand(address, config, {
        destFile: opts['destFile'] as string | undefined,
      }),
    );
  },
);

// --- wallet ---
addGlobalOptions(
  program
    .command('wallet')
    .description('Show wallet addresses derived from seed'),
).action(async (opts: Record<string, unknown>) => {
  await withConfig(opts, walletCommand);
});

// --- script ---
program
  .command('script')
  .description(
    'Generate a TypeScript interaction script from a compiled contract',
  )
  .argument('<contractDir>', 'Path to compiled contract directory')
  .option('--address <addr>', 'Deployed contract address')
  .option('-o, --output <path>', 'Output file path')
  .option('--network <name>', 'Network name to bake into script')
  .option(
    '--docker-node <name>',
    'Docker node container to bake into script',
  )
  .action(
    async (
      contractDir: string,
      opts: Record<string, unknown>,
    ) => {
      try {
        await scriptCommand(contractDir, {
          address: opts['address'] as string | undefined,
          output: opts['output'] as string | undefined,
          network: opts['network'] as string | undefined,
          dockerNode: opts['dockerNode'] as string | undefined,
        });
      } catch (err) {
        log.error(
          err instanceof Error ? err.message : String(err),
        );
        process.exitCode = 1;
      }
    },
  );

program.parse();
