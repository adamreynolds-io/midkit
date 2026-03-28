import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface CircuitParam {
  readonly name: string;
  readonly type: string;
}

export interface CircuitSignature {
  readonly name: string;
  readonly params: CircuitParam[];
  readonly returnType: string;
}

export interface LedgerField {
  readonly name: string;
  readonly type: string;
}

export interface ParsedContract {
  readonly contractName: string;
  readonly circuits: CircuitSignature[];
  readonly constructorParams: CircuitParam[];
  readonly ledger: LedgerField[];
}

/**
 * Find the index.d.ts inside a contract directory.
 * Structure: contractDir/managed/<name>/contract/index.d.ts
 */
export function findIndexDts(contractDir: string): {
  path: string;
  contractName: string;
} {
  const managedDir = join(contractDir, 'managed');
  let entries: string[];
  try {
    entries = readdirSync(managedDir);
  } catch {
    throw new Error(
      `No managed/ directory found in ${contractDir}. ` +
        'Is this a compiled contract directory?',
    );
  }

  const contractName = entries[0];
  if (!contractName) {
    throw new Error(`No contract found in ${managedDir}`);
  }

  const dtsPath = join(
    managedDir,
    contractName,
    'contract',
    'index.d.ts',
  );

  return { path: dtsPath, contractName };
}

/**
 * Parse a compiled contract's index.d.ts to extract circuit
 * signatures, constructor params, and ledger fields.
 */
export function parseContractTypes(
  indexDts: string,
  contractName: string,
): ParsedContract {
  return {
    contractName,
    circuits: parseCircuits(indexDts),
    constructorParams: parseConstructor(indexDts),
    ledger: parseLedger(indexDts),
  };
}

/**
 * Parse a contract directory and return the parsed contract info.
 */
export function parseContract(contractDir: string): ParsedContract {
  const { path, contractName } = findIndexDts(contractDir);
  const content = readFileSync(path, 'utf-8');
  return parseContractTypes(content, contractName);
}

// --- Internal parsing ---

/**
 * Extract the body of a type block like:
 *   export type ImpureCircuits<PS> = { ... }
 * Returns the content between the outer braces.
 */
function extractTypeBody(
  source: string,
  typeName: string,
): string | undefined {
  const pattern = new RegExp(
    `export\\s+type\\s+${typeName}[^=]*=\\s*\\{`,
  );
  const match = pattern.exec(source);
  if (!match) return undefined;

  const start = match.index + match[0].length;
  let depth = 1;
  let i = start;
  while (i < source.length && depth > 0) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') depth--;
    i++;
  }

  return source.slice(start, i - 1);
}

/**
 * Parse circuit method signatures from a type body.
 * Each method looks like:
 *   methodName(context: ..., param1: type1, ...): CircuitResults<PS, ReturnType>;
 */
function parseCircuits(source: string): CircuitSignature[] {
  const body = extractTypeBody(source, 'ImpureCircuits');
  if (!body || body.trim().length === 0) return [];

  const circuits: CircuitSignature[] = [];

  // Normalize whitespace: collapse newlines into spaces
  const normalized = body.replace(/\n\s*/g, ' ');

  // Match each method signature
  const methodPattern =
    /(\w+)\s*\((.*?)\)\s*:\s*__compactRuntime\.CircuitResults<PS,\s*(.*?)>\s*;/g;

  let methodMatch;
  while (
    (methodMatch = methodPattern.exec(normalized)) !== null
  ) {
    const name = methodMatch[1]!;
    const rawParams = methodMatch[2]!;
    const rawReturn = methodMatch[3]!.trim();

    const params = parseParams(rawParams);
    const returnType = normalizeReturnType(rawReturn);

    circuits.push({ name, params, returnType });
  }

  return circuits;
}

/**
 * Parse parameter list, skipping the context parameter.
 * Input: "context: __compactRuntime.CircuitContext<PS>, amount_0: bigint"
 * Output: [{ name: "amount", type: "bigint" }]
 */
function parseParams(rawParams: string): CircuitParam[] {
  if (!rawParams.trim()) return [];

  const params: CircuitParam[] = [];
  let depth = 0;
  let current = '';

  // Split by commas, respecting nested braces
  for (const ch of rawParams) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;

    if (ch === ',' && depth === 0) {
      const param = parseOneParam(current.trim());
      if (param) params.push(param);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) {
    const param = parseOneParam(current.trim());
    if (param) params.push(param);
  }

  return params;
}

function parseOneParam(
  raw: string,
): CircuitParam | undefined {
  // Skip the context parameter
  if (raw.includes('CircuitContext') || raw.includes('ConstructorContext')) {
    return undefined;
  }

  const colonIdx = raw.indexOf(':');
  if (colonIdx === -1) return undefined;

  let name = raw.slice(0, colonIdx).trim();
  const type = raw.slice(colonIdx + 1).trim();

  // Strip trailing _0 suffix that compactc adds
  name = name.replace(/_0$/, '');

  return { name, type: normalizeType(type) };
}

function normalizeType(type: string): string {
  // Collapse whitespace
  return type.replace(/\s+/g, ' ').trim();
}

function normalizeReturnType(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '[]' || trimmed === 'void') return 'void';
  return normalizeType(trimmed);
}

/**
 * Parse constructor parameters from the Contract class:
 *   initialState(context: ..., param1: type1, ...): ConstructorResult<PS>;
 */
function parseConstructor(source: string): CircuitParam[] {
  const pattern =
    /initialState\s*\((.*?)\)\s*:\s*__compactRuntime\.ConstructorResult/s;
  const match = pattern.exec(source);
  if (!match) return [];

  const rawParams = match[1]!.replace(/\n\s*/g, ' ');
  return parseParams(rawParams);
}

/**
 * Parse ledger fields from:
 *   export type Ledger = { readonly field: type; ... }
 */
function parseLedger(source: string): LedgerField[] {
  const body = extractTypeBody(source, 'Ledger');
  if (!body || body.trim().length === 0) return [];

  const fields: LedgerField[] = [];
  const fieldPattern = /readonly\s+(\w+)\s*:\s*([^;]+);/g;

  let fieldMatch;
  while ((fieldMatch = fieldPattern.exec(body)) !== null) {
    fields.push({
      name: fieldMatch[1]!,
      type: fieldMatch[2]!.trim(),
    });
  }

  return fields;
}
