import type { Address } from 'viem';
import type { ChainConfig } from './types';
import { createChainRegistry } from './registry';

/**
 * Shipped chain list. Exactly one enabled entry (Arbitrum Sepolia).
 *
 * Live escrow is v4 (timeout fix). v3 remains on /recorded as the prior version
 * and is never the live address after this config PR.
 */
const V3_ESCROW = '0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed' as Address;
const V4_ESCROW = '0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79' as Address;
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
    escrow: { address: V4_ESCROW, version: 'v4', deployBlock: 334254242n },
    priorVersions: [
      { escrow: V3_ESCROW, token: MOCK_TOKEN, label: 'v3 · mock token · Oct 28, 2026' },
    ],
    faucets: {
      usdc: 'https://faucet.circle.com/',
      eth: 'https://docs.arbitrum.io/chain-info',
    },
    preparedAgreementId: 1n,
    timeoutEnabled: true,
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