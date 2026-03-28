/** Docker networking mode */
export interface DockerLocalConfig {
  readonly nodeContainer: string;
}

/** Per-network configuration */
export interface NetworkConfig {
  /** Midnight network name (undeployed, testnet, mainnet) */
  readonly network: string;
  /** Node WebSocket URL (for remote mode) */
  readonly nodeUrl?: string;
  /** Remote ZK proof server URL */
  readonly proofServer?: string;
  /** Fetch cache config: inmemory, redb:<file>, postgres://<url> */
  readonly fetchCache?: string;
  /** Docker networking (local mode — shares container network) */
  readonly docker?: DockerLocalConfig;
}

/** midkit.config.ts shape */
export interface MidkitConfig {
  /** Toolkit Docker image with tag */
  readonly image: string;
  /** Default network profile name */
  readonly defaultNetwork: string;
  /** Named network profiles */
  readonly networks: Record<string, NetworkConfig>;
  /** Container path to contract.config.ts */
  readonly contractConfig?: string;
}

/** Resolved runtime config (CLI flags merged with config file) */
export interface ResolvedConfig {
  readonly image: string;
  readonly network: string;
  readonly nodeUrl: string | undefined;
  readonly proofServer: string | undefined;
  readonly fetchCache: string | undefined;
  readonly seed: string;
  readonly contractConfig: string;
  readonly dockerNodeContainer: string | undefined;
}

/** Result from a Docker toolkit command */
export interface CommandResult {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
}

/** Deployment record stored in .midkit/deployments/ */
export interface DeploymentRecord {
  readonly address: string;
  readonly contractDir: string;
  readonly network: string;
  readonly nodeUrl: string | undefined;
  readonly image: string;
  readonly timestamp: string;
}
