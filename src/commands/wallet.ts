import type { ResolvedConfig } from '../types.js';
import * as log from '../log.js';
import * as walletService from '../services/wallet.js';

export async function walletCommand(
  config: ResolvedConfig,
): Promise<void> {
  log.info('Fetching wallet addresses...');

  const [coinPublic, shielded, unshielded] = await Promise.all([
    walletService.getCoinPublicKey(config),
    walletService.getShieldedAddress(config),
    walletService.getUnshieldedAddress(config),
  ]);

  console.log();
  console.log(`  Coin public key:    ${coinPublic}`);
  console.log(`  Shielded address:   ${shielded}`);
  console.log(`  Unshielded address: ${unshielded}`);
  console.log();
}
