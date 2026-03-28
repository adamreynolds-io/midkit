import { command } from '../docker/builder.js';
import { runToolkit } from '../docker/executor.js';
import {
  createVolumeMounts,
  toContainerPath,
} from '../docker/paths.js';
import type { ResolvedConfig } from '../types.js';

/**
 * Get the contract address from a deploy transaction file.
 * The toolkit prints the address to stdout.
 */
export async function getContractAddress(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    srcFile: string;
  },
): Promise<string> {
  const cmd = command(config)
    .contractAddress()
    .withSrcFile(toContainerPath(opts.srcFile, tempDir))
    .build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to get contract address: ${result.stderr || result.stdout}`,
    );
  }

  const address = result.stdout.trim().split('\n').pop()?.trim();
  if (!address) {
    throw new Error('No contract address in toolkit output');
  }
  return address;
}

/** Fetch on-chain contract state and write to a file. */
export async function getContractState(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    contractAddress: string;
    destFile: string;
  },
): Promise<void> {
  const cmd = command(config)
    .contractState()
    .withContractAddress(opts.contractAddress)
    .withSrcUrl()
    .withFetchCache()
    .withDestFile(toContainerPath(opts.destFile, tempDir))
    .build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to get contract state: ${result.stderr || result.stdout}`,
    );
  }
}
