import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { parseContract } from '../src/services/contract-parser.js';
import { generateTemplate } from '../src/services/template-generator.js';

const FIXTURES = join(import.meta.dirname, 'fixtures');

const DEFAULT_OPTIONS = {
  contractDir: './compiled/counter',
  address: 'abc123def456',
  network: 'undeployed',
  dockerNode: 'my-node',
} as const;

describe('generateTemplate — counter', () => {
  const parsed = parseContract(join(FIXTURES, 'counter'));
  const output = generateTemplate(parsed, DEFAULT_OPTIONS);

  it('includes shebang line', () => {
    expect(output).toMatch(/^#!\/usr\/bin\/env npx tsx/);
  });

  it('includes contract address', () => {
    expect(output).toContain("'abc123def456'");
  });

  it('includes docker node flag', () => {
    expect(output).toContain("'--docker-node', 'my-node'");
  });

  it('includes network flag', () => {
    expect(output).toContain("'--network', 'undeployed'");
  });

  it('generates increment function with no args', () => {
    expect(output).toContain('function increment()');
    expect(output).toContain(
      "midkit('call', CONTRACT_ADDRESS, 'increment')",
    );
  });

  it('generates decrement function with bigint arg', () => {
    expect(output).toContain(
      'function decrement(amount: bigint)',
    );
    expect(output).toContain('amount.toString()');
  });

  it('generates reset function', () => {
    expect(output).toContain('function reset()');
  });

  it('documents ledger fields', () => {
    expect(output).toContain('// readonly round: bigint');
  });

  it('documents constructor params', () => {
    expect(output).toContain(
      '// initialState(initial_increment: bigint)',
    );
  });

  it('includes midkit helper function', () => {
    expect(output).toContain(
      'function midkit(command: string, ...args: string[])',
    );
  });

  it('includes starter call', () => {
    expect(output).toContain('increment();');
  });
});

describe('generateTemplate — minter', () => {
  const parsed = parseContract(join(FIXTURES, 'minter'));
  const output = generateTemplate(parsed, {
    ...DEFAULT_OPTIONS,
    dockerNode: undefined,
  });

  it('generates functions with Uint8Array as string params', () => {
    expect(output).toContain(
      'function mintUnshieldedToSelfTest(domainSep: string, amount: bigint)',
    );
  });

  it('generates functions with object params as string', () => {
    expect(output).toContain(
      'function receiveShieldedTest(coin: string)',
    );
  });

  it('does not include docker node flag when undefined', () => {
    expect(output).not.toContain('--docker-node');
  });

  it('documents return types in JSDoc', () => {
    expect(output).toMatch(
      /mintShieldedToSelfTest.*→.*nonce: Uint8Array/,
    );
  });

  it('passes bigint args with .toString()', () => {
    expect(output).toContain('amount.toString()');
  });

  it('passes string args directly', () => {
    // domainSep is Uint8Array → string, passed directly
    const lines = output.split('\n');
    const mintLine = lines.find((l) =>
      l.includes("'mintUnshieldedToSelfTest'"),
    );
    expect(mintLine).toContain('domainSep');
    expect(mintLine).not.toContain('domainSep.toString()');
  });
});
