import { join } from 'node:path';
import { command } from '../docker/builder.js';
import { runToolkit } from '../docker/executor.js';
import { createVolumeMounts, toContainerPath } from '../docker/paths.js';
import type { ResolvedConfig } from '../types.js';

/** Generate a deploy intent. */
export async function generateDeployIntent(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    coinPublic: string;
    outputIntent: string;
    outputPrivateState: string;
    outputZswapState: string;
    constructorArgs: string[] | undefined;
  },
): Promise<void> {
  const cmd = command(config)
    .generateIntent('deploy')
    .withContractConfig()
    .withNetwork()
    .withCoinPublic(opts.coinPublic)
    .withOutputIntent(toContainerPath(opts.outputIntent, tempDir))
    .withOutputPrivateState(
      toContainerPath(opts.outputPrivateState, tempDir),
    )
    .withOutputZswapState(
      toContainerPath(opts.outputZswapState, tempDir),
    )
    .withArgs(...(opts.constructorArgs ?? []))
    .build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to generate deploy intent: ${result.stderr || result.stdout}`,
    );
  }
}

/** Generate a circuit call intent. */
export async function generateCircuitIntent(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    coinPublic: string;
    contractAddress: string;
    inputOnchainState: string;
    inputPrivateState: string;
    inputZswapState: string | undefined;
    outputIntent: string;
    outputPrivateState: string;
    outputZswapState: string;
    outputResult: string | undefined;
    circuitName: string;
    circuitParams: string[] | undefined;
  },
): Promise<void> {
  const builder = command(config)
    .generateIntent('circuit')
    .withContractConfig()
    .withNetwork()
    .withSrcUrl()
    .withFetchCache()
    .withCoinPublic(opts.coinPublic)
    .withInputOnchainState(
      toContainerPath(opts.inputOnchainState, tempDir),
    )
    .withInputPrivateState(
      toContainerPath(opts.inputPrivateState, tempDir),
    )
    .withContractAddress(opts.contractAddress)
    .withOutputIntent(toContainerPath(opts.outputIntent, tempDir))
    .withOutputPrivateState(
      toContainerPath(opts.outputPrivateState, tempDir),
    )
    .withOutputZswapState(
      toContainerPath(opts.outputZswapState, tempDir),
    );

  // Note: --input-zswap-state is not supported by all toolkit versions.
  // The zswap state is chained via output-zswap-state between calls.

  if (opts.outputResult) {
    builder.withOutputResult(
      toContainerPath(opts.outputResult, tempDir),
    );
  }

  const cmd = builder
    .withCircuitName(opts.circuitName)
    .withArgs(...(opts.circuitParams ?? []))
    .build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to generate circuit intent for ${opts.circuitName}: ${result.stderr || result.stdout}`,
    );
  }
}
