# midkit

Developer CLI for deploying and interacting with smart contracts on the Midnight network.

Midkit wraps the [Midnight Toolkit](https://hub.docker.com/r/midnightntwrk/midnight-node-toolkit) Docker image with a simple command-line interface. You compile your contract with `compactc`, then use midkit to deploy, call circuits, and generate interaction scripts.

```bash
compactc counter.compact ./compiled/counter          # compile
midkit deploy ./compiled/counter --seed $SEED 0      # deploy
midkit call <address> increment --seed $SEED         # call a circuit
midkit script ./compiled/counter --address <address>  # generate typed script
```

## Prerequisites

- [Node.js](https://nodejs.org/) 22+
- [Docker](https://docs.docker.com/get-docker/)
- A compiled Compact contract (output from `compactc`)

## Install

```bash
npx midkit --help
```

Or install globally:

```bash
npm install -g midkit
```

## Commands

### `midkit deploy <contractDir> [args...]`

Deploy a smart contract to the Midnight network.

```bash
midkit deploy ./compiled/counter \
  --seed $MIDKIT_SEED \
  --docker-node my-node \
  0
```

The deploy flow:
1. Derives wallet addresses from seed
2. Generates a deploy intent from the compiled contract
3. Proves and balances the transaction
4. Submits to the network
5. Verifies the contract is on-chain
6. Saves a deployment record to `.midkit/deployments/`

### `midkit call <address> <circuit> [args...]`

Call a circuit on a deployed contract.

```bash
midkit call d71cee79 increment --seed $MIDKIT_SEED --docker-node my-node
midkit call d71cee79 decrement --seed $MIDKIT_SEED --docker-node my-node 5
```

The address can be a short prefix — midkit looks it up from `.midkit/deployments/`. Private state is automatically loaded from the previous call and updated after each execution.

### `midkit script <contractDir>`

Generate a TypeScript interaction script from a compiled contract.

```bash
midkit script ./compiled/counter --address d71cee79... --docker-node my-node
```

Produces a `counter.script.ts` with typed function wrappers for every circuit:

```typescript
/** increment() → void */
function increment() {
  return midkit('call', CONTRACT_ADDRESS, 'increment');
}

/** decrement(amount: bigint) → void */
function decrement(amount: bigint) {
  return midkit('call', CONTRACT_ADDRESS, 'decrement', amount.toString());
}
```

Run it with:

```bash
MIDKIT_SEED=<seed> npx tsx counter.script.ts
```

### `midkit state <address>`

Fetch contract state from the chain.

```bash
midkit state d71cee79 --seed $MIDKIT_SEED --docker-node my-node
midkit state d71cee79 --seed $MIDKIT_SEED -o state.mn
```

### `midkit wallet`

Show wallet addresses derived from a seed.

```bash
midkit wallet --seed $MIDKIT_SEED
```

## Options

All commands that interact with the network accept these flags:

| Flag | Env var | Description |
|------|---------|-------------|
| `--seed <hex>` | `MIDKIT_SEED` | Wallet seed (required) |
| `--network <name>` | `MIDKIT_NETWORK` | Network profile name |
| `--node-url <url>` | `MIDKIT_NODE_URL` | Node WebSocket URL |
| `--docker-node <name>` | — | Docker container name of the node |
| `--proof-server <url>` | `MIDKIT_PROOF_SERVER` | Remote ZK proof server |
| `--fetch-cache <config>` | `MIDKIT_FETCH_CACHE` | Cache backend (inmemory, redb, postgres) |
| `--image <image>` | `MIDKIT_IMAGE` | Toolkit Docker image |
| `--contract-config <path>` | `MIDKIT_CONTRACT_CONFIG` | Container path to contract.config.ts |

## Configuration file

Create `midkit.config.ts` in your project root to avoid repeating flags:

```typescript
import { defineConfig } from 'midkit';

export default defineConfig({
  image: 'midnightntwrk/midnight-node-toolkit:0.22.3',
  defaultNetwork: 'local',

  networks: {
    local: {
      network: 'undeployed',
      docker: { nodeContainer: 'my-node' },
    },
    testnet: {
      network: 'testnet',
      nodeUrl: 'wss://rpc.testnet.midnight.network',
      proofServer: 'https://prove.testnet.midnight.network',
    },
  },
});
```

Seeds are never stored in config — use `--seed` or `MIDKIT_SEED`.

## State directory

Midkit stores deployment records and private state in `.midkit/`:

```
.midkit/
  deployments/
    d71cee7935e4.json     # contract address, dir, network, timestamp
  state/
    d71cee7935e4/
      private_state.json  # latest private state
      zswap_state.json    # latest zswap state
```

Add `.midkit/` to your `.gitignore`.

## Local development

Start a local Midnight node, indexer, and proof server with Docker Compose (see [midnight-local-dev](https://github.com/midnightntwrk/midnight-local-dev)), then point midkit at the node container:

```bash
midkit deploy ./compiled/counter \
  --seed 0000000000000000000000000000000000000000000000000000000000000001 \
  --docker-node midnight-node \
  --network undeployed \
  0
```

## Development

```bash
npm install
npm run build
npm test               # unit tests
npm test -- --timeout 300000  # include e2e tests (needs Docker + running node)
```

## License

Apache-2.0
