import type { Address } from 'viem';
import type { ChainConfig } from './types';
import { createChainRegistry } from './registry';

/**
 * Shipped chain list. Exactly one enabled entry (Arbitrum Sepolia).
 *
 * After v4 deploy (operator step, not the builder): set `escrow.address` to the verified
 * contract, set `escrow.version` to `v4`, and set `timeoutEnabled` to true when copy is bound.
 * Until then v3 remains the live escrow address and timeout stays disabled.
 */
const V3_ESCROW = '0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed' as Address;
const MOCK_TOKEN = '0x11aa41c1d312931852dad937718635f7949a4a82' as Address;
const OFFICIAL_USDC = '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d' as Address;

export const CHAINS: readonly ChainConfig[] = [
  {
    chainId: 421614,
    name: 'Arbitrum Sepolia',
    rpcEnvVar: 'NEXT_PUBLIC_RPC_ARBITRUM_SEPOLIA',
    publicRpcFallback: 'https://sepolia-rollup.arbitrum.io/rpc',
    explorer: 'https://sepolia.arbiscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    usdc: { address: OFFICIAL_USDC, decimals: 6, symbol: 'USDC' },
    escrow: { address: V3_ESCROW, version: 'v3', deployBlock: 323738269n },
    priorVersions: [
      { escrow: V3_ESCROW, token: MOCK_TOKEN, label: 'v3 · mock token · Oct 28, 2026' },
    ],
    faucets: {
      usdc: 'https://faucet.circle.com/',
      eth: 'https://docs.arbitrum.io/chain-info',
    },
    preparedAgreementId: null,
    timeoutEnabled: false,
    enabled: true,
  },
] as const;

const registry = createChainRegistry(CHAINS);

export const enabledChains = () => registry.enabledChains();
export const getChain = (chainId: number) => registry.getChain(chainId);
export const defaultChain = () => registry.defaultChain();
export const isEnabledChain = (chainId: number) => registry.isEnabledChain(chainId);
export const explorerTx = (chainId: number, hash: string) => registry.explorerTx(chainId, hash);
export const explorerAddress = (chainId: number, addr: string) => registry.explorerAddress(chainId, addr);
export const chainRpcUrl = (chain: ChainConfig) => registry.chainRpcUrl(chain);
export { createChainRegistry };