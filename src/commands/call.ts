import { mkdtemp, readFile, rm, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { ResolvedConfig } from '../types.js';
import * as log from '../log.js';
import * as walletService from '../services/wallet.js';
import * as intentService from '../services/intent.js';
import * as txService from '../services/transaction.js';
import * as contractService from '../services/contract.js';
import * as stateManager from '../state.js';
import {
  CONTRACT_STATE_FILE,
  TEMP_ZSWAP_FILE,
} from '../constants.js';

export async function callCommand(
  address: string,
  circuitName: string,
  circuitArgs: string[],
  config: ResolvedConfig,
): Promise<void> {
  // Load deployment record
  const deployment = await stateManager.loadDeployment(address);
  const contractDir = deployment.contractDir;

  if (!existsSync(contractDir)) {
    throw new Error(
      `Contract directory from deployment not found: ${contractDir}\n` +
        'Has the compiled contract been moved or deleted?',
    );
  }

  log.info(
    `Calling circuit '${circuitName}' on ${deployment.address.slice(0, 16)}...`,
  );

  const tempDir = await mkdtemp(join(tmpdir(), 'midkit-'));

  try {
    // Copy existing private state to temp dir
    const privateStateSrc = stateManager.getContractStatePath(
      deployment.address,
      'private_state.json',
    );
    const zswapStateSrc = stateManager.getContractStatePath(
      deployment.address,
      'zswap_state.json',
    );

    const inputPrivateState = join(tempDir, 'input_private_state.json');
    const inputZswapState = join(tempDir, 'input_zswap_state.json');

    if (existsSync(privateStateSrc)) {
      await copyFile(privateStateSrc, inputPrivateState);
    } else {
      throw new Error(
        `No private state found for ${address}. Was the contract deployed with midkit?`,
      );
    }

    if (existsSync(zswapStateSrc)) {
      await copyFile(zswapStateSrc, inputZswapState);
    }

    // Step 1: Get wallet addresses
    log.step('Fetching wallet addresses...');
    const [coinPublic, shielded] = await Promise.all([
      walletService.getCoinPublicKey(config),
      walletService.getShieldedAddress(config),
    ]);

    // Step 2: Fetch on-chain contract state
    log.step('Fetching on-chain contract state...');
    const stateFile = join(tempDir, CONTRACT_STATE_FILE);
    await contractService.getContractState(
      config,
      tempDir,
      contractDir,
      {
        contractAddress: deployment.address,
        destFile: stateFile,
      },
    );
    log.success('Contract state fetched');

    // Step 3: Generate circuit intent
    log.step(`Generating circuit intent for '${circuitName}'...`);
    const intentFile = join(tempDir, `${circuitName}.bin`);
    const outputPrivateState = join(tempDir, 'output_private_state.json');
    const outputZswapState = join(tempDir, TEMP_ZSWAP_FILE);
    const outputResult = join(tempDir, 'result.json');

    await intentService.generateCircuitIntent(
      config,
      tempDir,
      contractDir,
      {
        coinPublic,
        contractAddress: deployment.address,
        inputOnchainState: stateFile,
        inputPrivateState,
        inputZswapState: existsSync(inputZswapState)
          ? inputZswapState
          : undefined,
        outputIntent: intentFile,
        outputPrivateState,
        outputZswapState,
        outputResult,
        circuitName,
        circuitParams: circuitArgs.length > 0 ? circuitArgs : undefined,
      },
    );
    log.success('Circuit intent generated');

    // Step 4: Send intent (prove + balance)
    log.step('Building transaction...');
    await txService.sendIntent(config, tempDir, contractDir, {
      intentFile,
      zswapStateFile: outputZswapState,
      shieldedDestination: shielded,
      destFile: undefined,
    });
    log.success('Transaction submitted');

    // Read and display result
    if (existsSync(outputResult)) {
      const resultContent = await readFile(outputResult, 'utf-8');
      try {
        const parsed = JSON.parse(resultContent) as unknown;
        console.log();
        console.log(`  Result: ${JSON.stringify(parsed)}`);
        console.log();
      } catch {
        console.log();
        console.log(`  Result: ${resultContent.trim()}`);
        console.log();
      }
    }

    // Update stored private state
    if (existsSync(outputPrivateState) && existsSync(outputZswapState)) {
      const newPrivateState = await readFile(
        outputPrivateState,
        'utf-8',
      );
      const newZswapState = await readFile(outputZswapState, 'utf-8');
      await stateManager.saveContractState(
        deployment.address,
        newPrivateState,
        newZswapState,
      );
    }

    log.success(`Circuit '${circuitName}' executed successfully`);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
