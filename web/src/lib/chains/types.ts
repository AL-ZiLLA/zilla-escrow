import type { Address } from 'viem';

export type ChainConfig = {
  chainId: number;
  name: string;
  rpcEnvVar: string;
  publicRpcFallback: string;
  explorer: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  usdc: { address: Address; decimals: number; symbol: 'USDC' };
  escrow: { address: Address | null; version: string; deployBlock?: bigint };
  priorVersions: { escrow: Address; token: Address; label: string }[];
  faucets: { usdc: string; eth: string | null };
  preparedAgreementId: bigint | null;
  timeoutEnabled: boolean;
  enabled: boolean;
};