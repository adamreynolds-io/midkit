/** Container path for temporary output files */
export const CONTAINER_OUT_PATH = '/out';

/** Container path for compiled contract files */
export const CONTAINER_CONTRACT_PATH = '/toolkit-js/contract';

/** Default container path for contract.config.ts */
export const DEFAULT_CONTRACT_CONFIG =
  '/toolkit-js/contract/contract.config.ts';

/** Workflow file names (used in tempDir) */
export const DEPLOY_INTENT_FILE = 'deploy.bin';
export const INITIAL_STATE_FILE = 'initial_state.json';
export const TEMP_ZSWAP_FILE = 'temp.json';
export const DEPLOY_TX_FILE = 'deploy_tx.mn';
export const CONTRACT_STATE_FILE = 'contract_state.mn';
export const VERIFY_STATE_FILE = 'verify_state.mn';

/** Default toolkit Docker image */
export const DEFAULT_IMAGE =
  'midnightntwrk/midnight-node-toolkit:0.22.3';

/** State directory name */
export const STATE_DIR = '.midkit';
