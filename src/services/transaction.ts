import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { command } from '../docker/builder.js';
import { runToolkit } from '../docker/executor.js';
import {
  createVolumeMounts,
  toContainerPath,
} from '../docker/paths.js';
import { CONTAINER_CONTRACT_PATH } from '../constants.js';
import type { ResolvedConfig } from '../types.js';

/**
 * Find the compiled contract subdirectory (managed/<name>) inside
 * a contract dir. The toolkit needs this path for prover/verifier keys.
 * Returns the container-relative path.
 */
function findCompiledContractPath(localContractDir: string): string {
  const managedDir = join(localContractDir, 'managed');
  try {
    const entries = readdirSync(managedDir);
    const contractName = entries[0];
    if (contractName) {
      return `${CONTAINER_CONTRACT_PATH}/managed/${contractName}`;
    }
  } catch {
    // No managed/ directory — fall back to contract root
  }
  return CONTAINER_CONTRACT_PATH;
}

/** Send an intent: proves, balances, and serializes to a tx file. */
export async function sendIntent(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    intentFile: string;
    zswapStateFile: string;
    shieldedDestination: string;
    destFile: string | undefined;
  },
): Promise<void> {
  const builder = command(config)
    .sendIntent()
    .withFundingSeed()
    .withSrcUrl()
    .withFetchCache()
    .withProofServer()
    .withIntentFile(toContainerPath(opts.intentFile, tempDir))
    .withCompiledContractDir(findCompiledContractPath(contractDir))
    .withZswapStateFile(
      toContainerPath(opts.zswapStateFile, tempDir),
    )
    .withShieldedDestination(opts.shieldedDestination);

  if (opts.destFile) {
    builder.withDestFile(toContainerPath(opts.destFile, tempDir));
  } else {
    builder.withDestUrl();
  }

  const cmd = builder.build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to send intent: ${result.stderr || result.stdout}`,
    );
  }
}

/** Submit a serialized transaction file to the network. */
export async function generateTxsSend(
  config: ResolvedConfig,
  tempDir: string,
  contractDir: string,
  opts: {
    srcFile: string;
  },
): Promise<void> {
  const cmd = command(config)
    .generateTxs()
    .withSrcFile(toContainerPath(opts.srcFile, tempDir))
    .withDestUrl()
    .withFetchCache()
    .withProofServer()
    .withRepetitions(1)
    .withAction('send')
    .build();

  const result = await runToolkit(config, cmd, {
    volumes: createVolumeMounts(tempDir, contractDir),
  });

  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to submit transaction: ${result.stderr || result.stdout}`,
    );
  }
}
