import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  MidkitConfig,
  NetworkConfig,
  ResolvedConfig,
} from './types.js';
import {
  DEFAULT_IMAGE,
  DEFAULT_CONTRACT_CONFIG,
} from './constants.js';

/** CLI flags that override config */
export interface CliFlags {
  readonly seed: string | undefined;
  readonly network: string | undefined;
  readonly nodeUrl: string | undefined;
  readonly proofServer: string | undefined;
  readonly fetchCache: string | undefined;
  readonly image: string | undefined;
  readonly contractConfig: string | undefined;
  readonly dockerNodeContainer: string | undefined;
}

/**
 * Load midkit.config.ts from cwd if it exists.
 * Returns undefined if no config file found.
 */
async function loadConfigFile(): Promise<MidkitConfig | undefined> {
  const configPath = join(process.cwd(), 'midkit.config.ts');

  if (!existsSync(configPath)) {
    return undefined;
  }

  // Try loading as compiled JS first, fall back to TS
  const jsPath = configPath.replace(/\.ts$/, '.js');
  const loadPath = existsSync(jsPath) ? jsPath : configPath;

  try {
    const mod = await import(pathToFileURL(loadPath).href) as {
      default: MidkitConfig | { default: MidkitConfig };
    };
    const config = 'default' in mod.default
      ? (mod.default as { default: MidkitConfig }).default
      : mod.default;
    return config;
  } catch {
    // Config file exists but can't be loaded — warn but continue
    return undefined;
  }
}

/**
 * Read an env var, returning undefined if empty.
 */
function env(name: string): string | undefined {
  const val = process.env[name];
  return val && val.length > 0 ? val : undefined;
}

/**
 * Resolve final config from: CLI flags > env vars > config file > defaults.
 * Throws if required values (seed) are missing.
 */
export async function resolveConfig(
  flags: CliFlags,
): Promise<ResolvedConfig> {
  const file = await loadConfigFile();

  // Determine which network profile to use
  const networkName =
    flags.network ??
    env('MIDKIT_NETWORK') ??
    file?.defaultNetwork ??
    'local';

  const profile: NetworkConfig | undefined =
    file?.networks[networkName];

  // Resolve each field: CLI > env > profile > default
  const image =
    flags.image ??
    env('MIDKIT_IMAGE') ??
    file?.image ??
    DEFAULT_IMAGE;

  const network =
    profile?.network ?? 'undeployed';

  const nodeUrl =
    flags.nodeUrl ??
    env('MIDKIT_NODE_URL') ??
    profile?.nodeUrl;

  const proofServer =
    flags.proofServer ??
    env('MIDKIT_PROOF_SERVER') ??
    profile?.proofServer;

  const fetchCache =
    flags.fetchCache ??
    env('MIDKIT_FETCH_CACHE') ??
    profile?.fetchCache;

  const seed =
    flags.seed ??
    env('MIDKIT_SEED') ??
    '';

  const contractConfig =
    flags.contractConfig ??
    env('MIDKIT_CONTRACT_CONFIG') ??
    file?.contractConfig ??
    DEFAULT_CONTRACT_CONFIG;

  const dockerNodeContainer =
    flags.dockerNodeContainer ??
    profile?.docker?.nodeContainer;

  if (!seed) {
    throw new Error(
      'Wallet seed is required. Provide --seed or set MIDKIT_SEED.',
    );
  }

  return {
    image,
    network,
    nodeUrl,
    proofServer,
    fetchCache,
    seed,
    contractConfig,
    dockerNodeContainer,
  };
}

/** Helper for midkit.config.ts — identity function for type checking. */
export function defineConfig(config: MidkitConfig): MidkitConfig {
  return config;
}
