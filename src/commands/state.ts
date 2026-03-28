import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import type { ResolvedConfig } from '../types.js';
import * as log from '../log.js';
import * as contractService from '../services/contract.js';
import * as stateManager from '../state.js';

export async function stateCommand(
  address: string,
  config: ResolvedConfig,
  opts: { destFile: string | undefined },
): Promise<void> {
  // Try loading deployment record for contract dir
  let contractDir: string;
  try {
    const deployment = await stateManager.loadDeployment(address);
    contractDir = deployment.contractDir;
    address = deployment.address;
  } catch {
    // No deployment record — use cwd as contract dir
    contractDir = process.cwd();
  }

  log.info(`Fetching contract state for ${address.slice(0, 16)}...`);

  const tempDir = await mkdtemp(join(tmpdir(), 'midkit-'));

  try {
    const destFile = join(tempDir, 'contract_state.mn');
    await contractService.getContractState(
      config,
      tempDir,
      contractDir,
      { contractAddress: address, destFile },
    );

    if (opts.destFile) {
      const { copyFile } = await import('node:fs/promises');
      await copyFile(destFile, resolve(opts.destFile));
      log.success(`State saved to ${opts.destFile}`);
    } else {
      log.success(`Contract state for ${address}`);
      console.log();
      console.log(`  Address: ${address}`);
      console.log(`  Network: ${config.network}`);
      console.log();
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
