import { writeFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { parseContract } from '../services/contract-parser.js';
import {
  generateTemplate,
  type TemplateOptions,
} from '../services/template-generator.js';
import * as stateManager from '../state.js';
import * as log from '../log.js';

export interface ScriptFlags {
  readonly address: string | undefined;
  readonly output: string | undefined;
  readonly network: string | undefined;
  readonly dockerNode: string | undefined;
}

export async function scriptCommand(
  contractDir: string,
  flags: ScriptFlags,
): Promise<void> {
  const absContractDir = resolve(contractDir);

  log.info(`Parsing contract from ${contractDir}...`);
  const parsed = parseContract(absContractDir);
  log.success(
    `Found ${parsed.circuits.length} circuit(s) in ${parsed.contractName}`,
  );

  // Resolve address
  let address = flags.address ?? '';
  if (!address) {
    // Try to find from recent deployment
    try {
      const files = await import('node:fs/promises');
      const deployDir = resolve('.midkit', 'deployments');
      const entries = await files.readdir(deployDir);
      if (entries.length > 0) {
        // Use the most recent deployment
        const latest = entries.sort().pop()!;
        const deployment = await stateManager.loadDeployment(
          latest.replace('.json', ''),
        );
        address = deployment.address;
        log.step(
          `Using deployment: ${address.slice(0, 16)}...`,
        );
      }
    } catch {
      // No deployments found
    }
  }

  if (!address) {
    address = '<CONTRACT_ADDRESS>';
    log.warn(
      'No address provided — template will use a placeholder. ' +
        'Pass --address or deploy first.',
    );
  }

  const options: TemplateOptions = {
    contractDir,
    address,
    network: flags.network ?? 'undeployed',
    dockerNode: flags.dockerNode,
  };

  const template = generateTemplate(parsed, options);

  const outputPath =
    flags.output ?? `${parsed.contractName}.script.ts`;
  writeFileSync(outputPath, template);

  log.success(`Script written to ${outputPath}`);
  console.log();

  // Show summary
  console.log('  Circuits:');
  for (const circuit of parsed.circuits) {
    const params = circuit.params
      .map((p) => `${p.name}: ${p.type}`)
      .join(', ');
    console.log(`    ${circuit.name}(${params})`);
  }
  console.log();

  if (parsed.constructorParams.length > 0) {
    const ctorParams = parsed.constructorParams
      .map((p) => `${p.name}: ${p.type}`)
      .join(', ');
    console.log(`  Constructor: initialState(${ctorParams})`);
    console.log();
  }

  if (parsed.ledger.length > 0) {
    console.log('  Ledger:');
    for (const field of parsed.ledger) {
      console.log(`    ${field.name}: ${field.type}`);
    }
    console.log();
  }

  log.info(
    `Run: MIDKIT_SEED=<seed> npx tsx ${outputPath}`,
  );
}
