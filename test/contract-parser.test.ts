import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import {
  parseContract,
  parseContractTypes,
  findIndexDts,
} from '../src/services/contract-parser.js';

const FIXTURES = join(import.meta.dirname, 'fixtures');

describe('findIndexDts', () => {
  it('finds index.d.ts in managed subdirectory', () => {
    const result = findIndexDts(join(FIXTURES, 'counter'));
    expect(result.contractName).toBe('counter');
    expect(result.path).toContain('managed/counter/contract/index.d.ts');
  });

  it('throws for missing managed directory', () => {
    expect(() => findIndexDts('/nonexistent')).toThrow(
      'No managed/ directory',
    );
  });
});

describe('parseContract — counter', () => {
  const parsed = parseContract(join(FIXTURES, 'counter'));

  it('extracts contract name', () => {
    expect(parsed.contractName).toBe('counter');
  });

  it('extracts all circuits', () => {
    expect(parsed.circuits).toHaveLength(3);
    const names = parsed.circuits.map((c) => c.name);
    expect(names).toContain('increment');
    expect(names).toContain('decrement');
    expect(names).toContain('reset');
  });

  it('parses increment as no-arg circuit', () => {
    const increment = parsed.circuits.find(
      (c) => c.name === 'increment',
    )!;
    expect(increment.params).toHaveLength(0);
    expect(increment.returnType).toBe('void');
  });

  it('parses decrement with bigint arg', () => {
    const decrement = parsed.circuits.find(
      (c) => c.name === 'decrement',
    )!;
    expect(decrement.params).toHaveLength(1);
    expect(decrement.params[0]!.name).toBe('amount');
    expect(decrement.params[0]!.type).toBe('bigint');
    expect(decrement.returnType).toBe('void');
  });

  it('parses constructor with bigint arg', () => {
    expect(parsed.constructorParams).toHaveLength(1);
    expect(parsed.constructorParams[0]!.name).toBe(
      'initial_increment',
    );
    expect(parsed.constructorParams[0]!.type).toBe('bigint');
  });

  it('parses ledger field', () => {
    expect(parsed.ledger).toHaveLength(1);
    expect(parsed.ledger[0]!.name).toBe('round');
    expect(parsed.ledger[0]!.type).toBe('bigint');
  });
});

describe('parseContract — minter', () => {
  const parsed = parseContract(join(FIXTURES, 'minter'));

  it('extracts contract name', () => {
    expect(parsed.contractName).toBe('minter');
  });

  it('extracts all circuits', () => {
    expect(parsed.circuits.length).toBeGreaterThanOrEqual(6);
    const names = parsed.circuits.map((c) => c.name);
    expect(names).toContain('mintUnshieldedToSelfTest');
    expect(names).toContain('sendUnshieldedToUser');
    expect(names).toContain('mintShieldedToSelfTest');
    expect(names).toContain('mintShieldedToUserTest');
    expect(names).toContain('receiveShieldedTest');
    expect(names).toContain('mintAndSendImmediate');
  });

  it('parses Uint8Array params', () => {
    const mint = parsed.circuits.find(
      (c) => c.name === 'mintUnshieldedToSelfTest',
    )!;
    expect(mint.params).toHaveLength(2);
    expect(mint.params[0]!.name).toBe('domainSep');
    expect(mint.params[0]!.type).toBe('Uint8Array');
    expect(mint.params[1]!.name).toBe('amount');
    expect(mint.params[1]!.type).toBe('bigint');
  });

  it('parses Uint8Array return type', () => {
    const mint = parsed.circuits.find(
      (c) => c.name === 'mintUnshieldedToSelfTest',
    )!;
    expect(mint.returnType).toBe('Uint8Array');
  });

  it('parses object return type', () => {
    const mint = parsed.circuits.find(
      (c) => c.name === 'mintShieldedToSelfTest',
    )!;
    expect(mint.returnType).toContain('nonce: Uint8Array');
    expect(mint.returnType).toContain('color: Uint8Array');
    expect(mint.returnType).toContain('value: bigint');
  });

  it('parses object param type', () => {
    const receive = parsed.circuits.find(
      (c) => c.name === 'receiveShieldedTest',
    )!;
    expect(receive.params).toHaveLength(1);
    expect(receive.params[0]!.name).toBe('coin');
    expect(receive.params[0]!.type).toContain(
      'nonce: Uint8Array',
    );
  });

  it('has no constructor params', () => {
    expect(parsed.constructorParams).toHaveLength(0);
  });

  it('has empty ledger', () => {
    expect(parsed.ledger).toHaveLength(0);
  });
});

describe('parseContractTypes — edge cases', () => {
  it('handles empty ImpureCircuits', () => {
    const dts = `
      export type ImpureCircuits<PS> = {
      }
    `;
    const parsed = parseContractTypes(dts, 'empty');
    expect(parsed.circuits).toHaveLength(0);
  });

  it('handles missing ImpureCircuits', () => {
    const dts = `export type Ledger = {}`;
    const parsed = parseContractTypes(dts, 'minimal');
    expect(parsed.circuits).toHaveLength(0);
  });
});
