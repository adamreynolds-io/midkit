import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { STATE_DIR } from './constants.js';
import type { DeploymentRecord } from './types.js';

function stateDir(): string {
  return join(process.cwd(), STATE_DIR);
}

function deploymentsDir(): string {
  return join(stateDir(), 'deployments');
}

function contractStateDir(shortAddr: string): string {
  return join(stateDir(), 'state', shortAddr);
}

function shortAddress(address: string): string {
  return address.slice(0, 12);
}

/** Ensure .midkit/ directory structure exists. */
export async function ensureStateDir(): Promise<void> {
  await mkdir(deploymentsDir(), { recursive: true });
  await mkdir(join(stateDir(), 'state'), { recursive: true });
}

/** Save a deployment record. */
export async function saveDeployment(
  record: DeploymentRecord,
): Promise<string> {
  await ensureStateDir();
  const short = shortAddress(record.address);
  const filePath = join(deploymentsDir(), `${short}.json`);
  await writeFile(filePath, JSON.stringify(record, null, 2) + '\n');
  return filePath;
}

/** Load a deployment record by address (full or short prefix). */
export async function loadDeployment(
  addressOrPrefix: string,
): Promise<DeploymentRecord> {
  const dir = deploymentsDir();
  if (!existsSync(dir)) {
    throw new Error(
      `No deployments found. Run 'midkit deploy' first.`,
    );
  }

  const files = await readdir(dir);
  const prefix = addressOrPrefix.replace(/^0x/, '').slice(0, 12);
  const match = files.find((f) => f.startsWith(prefix));

  if (!match) {
    throw new Error(
      `No deployment found for address ${addressOrPrefix}.\n` +
        `Available: ${files.map((f) => f.replace('.json', '')).join(', ') || 'none'}`,
    );
  }

  const content = await readFile(join(dir, match), 'utf-8');
  return JSON.parse(content) as DeploymentRecord;
}

/** Save private state files for a deployed contract. */
export async function saveContractState(
  address: string,
  privateState: string,
  zswapState: string,
): Promise<void> {
  const dir = contractStateDir(shortAddress(address));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'private_state.json'), privateState);
  await writeFile(join(dir, 'zswap_state.json'), zswapState);
}

/** Load private state file path for a contract. */
export function getContractStatePath(
  address: string,
  file: 'private_state.json' | 'zswap_state.json',
): string {
  return join(
    contractStateDir(shortAddress(address)),
    file,
  );
}
