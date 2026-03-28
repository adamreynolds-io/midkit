import { command } from '../docker/builder.js';
import { runToolkit } from '../docker/executor.js';
import type { ResolvedConfig } from '../types.js';

/**
 * Parse a single-line value from toolkit stdout.
 * The toolkit prints addresses/keys as plain text on stdout.
 */
function parseStdout(stdout: string, label: string): string {
  const trimmed = stdout.trim();
  if (!trimmed) {
    throw new Error(`No output from toolkit for ${label}`);
  }
  // Take the last non-empty line (skip any log noise)
  const lines = trimmed.split('\n').filter((l) => l.trim().length > 0);
  const value = lines[lines.length - 1]?.trim();
  if (!value) {
    throw new Error(`Could not parse ${label} from toolkit output`);
  }
  return value;
}

/** Get the wallet's coin public key. */
export async function getCoinPublicKey(
  config: ResolvedConfig,
): Promise<string> {
  const cmd = command(config)
    .showAddress('coin-public')
    .withNetwork()
    .withSeed()
    .build();

  const result = await runToolkit(config, cmd);
  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to get coin public key: ${result.stderr || result.stdout}`,
    );
  }
  return parseStdout(result.stdout, 'coin public key');
}

/** Get the wallet's shielded address. */
export async function getShieldedAddress(
  config: ResolvedConfig,
): Promise<string> {
  const cmd = command(config)
    .showAddress('shielded')
    .withNetwork()
    .withSeed()
    .build();

  const result = await runToolkit(config, cmd);
  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to get shielded address: ${result.stderr || result.stdout}`,
    );
  }
  return parseStdout(result.stdout, 'shielded address');
}

/** Get the wallet's unshielded address. */
export async function getUnshieldedAddress(
  config: ResolvedConfig,
): Promise<string> {
  const cmd = command(config)
    .showAddress('unshielded')
    .withNetwork()
    .withSeed()
    .build();

  const result = await runToolkit(config, cmd);
  if (result.exitCode !== 0) {
    throw new Error(
      `Failed to get unshielded address: ${result.stderr || result.stdout}`,
    );
  }
  return parseStdout(result.stdout, 'unshielded address');
}
