import type { ResolvedConfig } from '../types.js';

/**
 * Fluent builder for toolkit CLI arguments.
 * Each method appends flags and returns `this` for chaining.
 */
export class ToolkitCommand {
  private parts: string[] = [];

  constructor(private config: ResolvedConfig) {}

  // --- Subcommands ---

  showAddress(
    type:
      | 'coin-public'
      | 'shielded'
      | 'unshielded'
      | 'unshielded-user-address-untagged'
      | 'dust'
      | 'dust-public'
      | 'coin-public-tagged',
  ): this {
    this.parts.push('show-address', `--${type}`);
    return this;
  }

  generateIntent(type: 'deploy' | 'circuit'): this {
    this.parts.push('generate-intent', type);
    return this;
  }

  sendIntent(): this {
    this.parts.push('send-intent');
    return this;
  }

  generateTxs(): this {
    this.parts.push('generate-txs');
    return this;
  }

  contractAddress(): this {
    this.parts.push('contract-address');
    return this;
  }

  contractState(): this {
    this.parts.push('contract-state');
    return this;
  }

  showWallet(): this {
    this.parts.push('show-wallet');
    return this;
  }

  // --- Parameters ---

  withNetwork(network?: string): this {
    this.parts.push('--network', network ?? this.config.network);
    return this;
  }

  withSeed(seed?: string): this {
    this.parts.push('--seed', seed ?? this.config.seed);
    return this;
  }

  withFundingSeed(seed?: string): this {
    this.parts.push('--funding-seed', seed ?? this.config.seed);
    return this;
  }

  withContractConfig(path?: string): this {
    this.parts.push('-c', path ?? this.config.contractConfig);
    return this;
  }

  withCoinPublic(key: string): this {
    this.parts.push('--coin-public', key);
    return this;
  }

  withSrcUrl(url?: string): this {
    this.parts.push('--src-url', url ?? this.config.nodeUrl ?? 'ws://127.0.0.1:9944');
    return this;
  }

  withDestUrl(url?: string): this {
    this.parts.push('--dest-url', url ?? this.config.nodeUrl ?? 'ws://127.0.0.1:9944');
    return this;
  }

  withSrcFile(file: string): this {
    this.parts.push('--src-file', file);
    return this;
  }

  withDestFile(file: string): this {
    this.parts.push('--dest-file', file);
    return this;
  }

  withIntentFile(file: string): this {
    this.parts.push('--intent-file', file);
    return this;
  }

  withCompiledContractDir(dir: string): this {
    this.parts.push('--compiled-contract-dir', dir);
    return this;
  }

  withContractAddress(address: string): this {
    this.parts.push('--contract-address', address);
    return this;
  }

  withZswapStateFile(file: string): this {
    this.parts.push('--zswap-state-file', file);
    return this;
  }

  withShieldedDestination(address: string): this {
    this.parts.push('--shielded-destination', address);
    return this;
  }

  withInputOnchainState(file: string): this {
    this.parts.push('--input-onchain-state', file);
    return this;
  }

  withInputPrivateState(file: string): this {
    this.parts.push('--input-private-state', file);
    return this;
  }

  withInputZswapState(file: string): this {
    this.parts.push('--input-zswap-state', file);
    return this;
  }

  withOutputIntent(file: string): this {
    this.parts.push('--output-intent', file);
    return this;
  }

  withOutputPrivateState(file: string): this {
    this.parts.push('--output-private-state', file);
    return this;
  }

  withOutputZswapState(file: string): this {
    this.parts.push('--output-zswap-state', file);
    return this;
  }

  withOutputResult(file: string): this {
    this.parts.push('--output-result', file);
    return this;
  }

  withRepetitions(count: number): this {
    this.parts.push('-r', count.toString());
    return this;
  }

  withAction(action: string): this {
    this.parts.push(action);
    return this;
  }

  withUntagged(): this {
    this.parts.push('--untagged');
    return this;
  }

  withCircuitName(name: string): this {
    this.parts.push(name);
    return this;
  }

  withArgs(...args: string[]): this {
    this.parts.push(...args);
    return this;
  }

  // --- External services (pass-through) ---

  withProofServer(): this {
    if (this.config.proofServer) {
      this.parts.push('--proof-server', this.config.proofServer);
    }
    return this;
  }

  withFetchCache(): this {
    if (this.config.fetchCache) {
      this.parts.push('--fetch-cache', this.config.fetchCache);
    }
    return this;
  }

  // --- Build ---

  build(): string[] {
    return this.parts;
  }
}

/** Create a new command builder from resolved config. */
export function command(config: ResolvedConfig): ToolkitCommand {
  return new ToolkitCommand(config);
}
