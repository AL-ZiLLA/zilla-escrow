/**
 * Arc Testnet-only guard for Circle agent scripts.
 * @see https://developers.circle.com/wallets/supported-blockchains
 */

export const ARC_TESTNET_CHAIN_ID = 5042002;
export const ARC_TESTNET_CIRCLE_CODE = 'ARC-TESTNET';

const REFUSED_CHAIN_IDS = new Set([
  5042, // Arc mainnet
  1, // Ethereum mainnet
  42161, // Arbitrum One
]);

const REFUSED_CIRCLE_CODES = new Set([
  'ARC',
  'ARB',
  'ARB-MAINNET',
  'ETH',
  'ETH-MAINNET',
]);

export function assertArcTestnetChainId(chainId: number): void {
  if (REFUSED_CHAIN_IDS.has(chainId)) {
    throw new Error(`Refusing chain id ${chainId}: testnet-only (use ${ARC_TESTNET_CHAIN_ID}).`);
  }
  if (chainId !== ARC_TESTNET_CHAIN_ID) {
    throw new Error(`Refusing chain id ${chainId}: only Arc Testnet (${ARC_TESTNET_CHAIN_ID}) is supported.`);
  }
}

export function assertArcTestnetCircleCode(blockchain: string): void {
  const code = blockchain.trim().toUpperCase();
  if (REFUSED_CIRCLE_CODES.has(code)) {
    throw new Error(`Refusing blockchain code ${blockchain}: mainnet not allowed.`);
  }
  if (code !== ARC_TESTNET_CIRCLE_CODE) {
    throw new Error(`Refusing blockchain code ${blockchain}: only ${ARC_TESTNET_CIRCLE_CODE} is supported.`);
  }
}

export function isRefusedChainId(chainId: number): boolean {
  return REFUSED_CHAIN_IDS.has(chainId) || chainId !== ARC_TESTNET_CHAIN_ID;
}