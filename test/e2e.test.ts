/**
 * End-to-end tests for midkit commands.
 *
 * Requires:
 * - Docker running
 * - A Midnight node container (issue-731-validation-node-1)
 * - The toolkit image (midnightntwrk/midnight-node-toolkit:0.22.3)
 * - A compiled counter contract at test/fixtures/counter/
 *
 * These tests deploy a real contract, call circuits, and
 * verify on-chain state. They take ~30-60s total.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync } from 'node:fs';

const CLI = join(import.meta.dirname, '..', 'dist', 'cli.js');
const FIXTURES = join(import.meta.dirname, 'fixtures');
const COUNTER_DIR = join(FIXTURES, 'counter');

const SEED =
  '0000000000000000000000000000000000000000000000000000000000000001';
const DOCKER_NODE = 'issue-731-validation-node-1';
const NETWORK = 'undeployed';

const BASE_FLAGS = [
  '--seed',
  SEED,
  '--docker-node',
  DOCKER_NODE,
  '--network',
  NETWORK,
  '--contract-config',
  '/toolkit-js/contract/contract.config.ts',
];

function midkit(...args: string[]): string {
  return execFileSync('node', [CLI, ...args], {
    encoding: 'utf-8',
    timeout: 300_000,
    cwd: mkdtempSync(join(tmpdir(), 'midkit-e2e-')),
  });
}

function midkitInDir(cwd: string, ...args: string[]): string {
  return execFileSync('node', [CLI, ...args], {
    encoding: 'utf-8',
    timeout: 300_000,
    cwd,
  });
}

/**
 * Check if the required Docker containers are running.
 * Skip the entire suite if not.
 */
function dockerNodeAvailable(): boolean {
  try {
    const result = execFileSync(
      'docker',
      ['inspect', DOCKER_NODE, '--format', '{{.State.Running}}'],
      { encoding: 'utf-8' },
    );
    return result.trim() === 'true';
  } catch {
    return false;
  }
}

describe.skipIf(!dockerNodeAvailable())(
  'e2e — against live node',
  () => {
    let deployedAddress: string;
    let workDir: string;

    beforeAll(() => {
      workDir = mkdtempSync(join(tmpdir(), 'midkit-e2e-'));
    });

    describe('wallet', () => {
      it('shows wallet addresses', () => {
        const output = midkit('wallet', ...BASE_FLAGS);
        expect(output).toContain('Coin public key:');
        expect(output).toContain('Shielded address:');
        expect(output).toContain('Unshielded address:');
      });
    });

    describe('deploy', () => {
      it(
        'deploys counter contract end-to-end',
        () => {
          const output = midkitInDir(
            workDir,
            'deploy',
            COUNTER_DIR,
            ...BASE_FLAGS,
            '0',
          );

          expect(output).toContain('Contract address:');
          expect(output).toContain('Contract state verified on-chain');
          expect(output).toContain('Done.');

          // Extract address from output
          const match = output.match(
            /Contract address:\s*([a-f0-9]{64})/,
          );
          expect(match).not.toBeNull();
          deployedAddress = match![1]!;

          // Check deployment record was saved
          const deploymentFiles = join(
            workDir,
            '.midkit',
            'deployments',
          );
          expect(existsSync(deploymentFiles)).toBe(true);
        },
        120_000,
      );
    });

    describe('call', () => {
      it(
        'calls increment circuit',
        () => {
          expect(deployedAddress).toBeDefined();

          const output = midkitInDir(
            workDir,
            'call',
            deployedAddress,
            'increment',
            ...BASE_FLAGS,
          );

          expect(output).toContain('Circuit intent generated');
          expect(output).toContain("'increment' executed successfully");
        },
        120_000,
      );
    });

    describe('state', () => {
      it(
        'fetches contract state',
        () => {
          expect(deployedAddress).toBeDefined();

          const output = midkitInDir(
            workDir,
            'state',
            deployedAddress,
            ...BASE_FLAGS,
          );

          expect(output).toContain('Contract state for');
          expect(output).toContain(deployedAddress);
        },
        60_000,
      );
    });

    describe('script', () => {
      it('generates interaction script from deployed contract', () => {
        expect(deployedAddress).toBeDefined();

        const outputFile = join(workDir, 'counter.script.ts');
        midkitInDir(
          workDir,
          'script',
          COUNTER_DIR,
          '--address',
          deployedAddress,
          '--docker-node',
          DOCKER_NODE,
          '--network',
          NETWORK,
          '--output',
          outputFile,
        );

        expect(existsSync(outputFile)).toBe(true);

        const content = readFileSync(outputFile, 'utf-8');
        expect(content).toContain(deployedAddress);
        expect(content).toContain('function increment()');
        expect(content).toContain(
          'function decrement(amount: bigint)',
        );
        expect(content).toContain('function reset()');
      });
    });
  },
);
