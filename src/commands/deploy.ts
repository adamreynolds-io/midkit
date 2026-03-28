import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import type { ResolvedConfig, DeploymentRecord } from '../types.js';
import * as log from '../log.js';
import * as walletService from '../services/wallet.js';
import * as intentService from '../services/intent.js';
import * as txService from '../services/transaction.js';
import * as contractService from '../services/contract.js';
import * as state from '../state.js';
import {
  CONTAINER_CONTRACT_PATH,
  DEPLOY_INTENT_FILE,
  INITIAL_STATE_FILE,
  TEMP_ZSWAP_FILE,
  DEPLOY_TX_FILE,
  VERIFY_STATE_FILE,
} from '../constants.js';

export async function deployCommand(
  contractDir: string,
  constructorArgs: string[],
  config: ResolvedConfig,
): Promise<void> {
  const absContractDir = resolve(contractDir);

  if (!existsSync(absContractDir)) {
    throw new Error(`Contract directory not found: ${absContractDir}`);
  }

  log.info(`Deploying contract from ${contractDir}...`);

  const tempDir = await mkdtemp(join(tmpdir(), 'midkit-'));

  try {
    // Step 1-2: Get wallet addresses
    log.step('Fetching wallet addresses...');
    const [coinPublic, shielded] = await Promise.all([
      walletService.getCoinPublicKey(config),
      walletService.getShieldedAddress(config),
    ]);
    log.success(`Coin public key: ${coinPublic.slice(0, 16)}...`);

    // Step 3: Generate deploy intent
    log.step('Generating deploy intent...');
    const intentFile = join(tempDir, DEPLOY_INTENT_FILE);
    const privateStateFile = join(tempDir, INITIAL_STATE_FILE);
    const zswapStateFile = join(tempDir, TEMP_ZSWAP_FILE);

    await intentService.generateDeployIntent(
      config,
      tempDir,
      absContractDir,
      {
        coinPublic,
        outputIntent: intentFile,
        outputPrivateState: privateStateFile,
        outputZswapState: zswapStateFile,
        constructorArgs:
          constructorArgs.length > 0 ? constructorArgs : undefined,
      },
    );

    if (!existsSync(intentFile)) {
      throw new Error('Deploy intent file was not created');
    }
    log.success('Deploy intent generated');

    // Step 4: Send intent (prove + balance → tx file)
    log.step('Building transaction (proving + balancing)...');
    const txFile = join(tempDir, DEPLOY_TX_FILE);

    await txService.sendIntent(
      config,
      tempDir,
      absContractDir,
      {
        intentFile,
        zswapStateFile,
        shieldedDestination: shielded,
        destFile: txFile,
      },
    );
    log.success('Transaction built');

    // Step 5: Submit to network
    log.step('Submitting to network...');
    await txService.generateTxsSend(
      config,
      tempDir,
      absContractDir,
      { srcFile: txFile },
    );
    log.success('Transaction submitted');

    // Step 6: Get contract address
    log.step('Extracting contract address...');
    const contractAddress =
      await contractService.getContractAddress(
        config,
        tempDir,
        absContractDir,
        { srcFile: txFile },
      );
    log.success(`Contract address: ${contractAddress}`);

    // Step 7: Verify on-chain state
    log.step('Verifying on-chain state...');
    try {
      await contractService.getContractState(
        config,
        tempDir,
        absContractDir,
        {
          contractAddress,
          destFile: join(tempDir, VERIFY_STATE_FILE),
        },
      );
      log.success('Contract state verified on-chain');
    } catch {
      log.warn(
        'Could not verify contract state (may need a few blocks to finalize)',
      );
    }

    // Save deployment record
    const record: DeploymentRecord = {
      address: contractAddress,
      contractDir: absContractDir,
      network: config.network,
      nodeUrl: config.nodeUrl,
      image: config.image,
      timestamp: new Date().toISOString(),
    };
    const recordPath = await state.saveDeployment(record);

    // Save private state for future circuit calls
    if (
      existsSync(privateStateFile) &&
      existsSync(zswapStateFile)
    ) {
      const ps = await readFile(privateStateFile, 'utf-8');
      const zs = await readFile(zswapStateFile, 'utf-8');
      await state.saveContractState(contractAddress, ps, zs);
    }

    console.log();
    log.success(`Done. Saved to ${recordPath}`);
    console.log();
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
