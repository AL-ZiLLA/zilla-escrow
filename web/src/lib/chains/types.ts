import type { Address } from 'viem';

/** Optional delivery-agent trust metadata; set by operator config PR after live operator steps. */
export type AgentProfile = {
  address: Address;
  kind: 'circle-wallet';
  erc8004AgentId?: bigint;
  /** Set only after the billing gate passes and a sponsored tx is confirmed in Console. */
  gasStationVerified?: boolean;
};

/** Operator sets after Arc deploy + Blockscout verify; absence means no live in-contract cap claim. */
export type SpendPolicyConfig = {
  address: Address;
  explorer: string;
  /** Documented demo caps (6-decimal ERC-20 units); must match on-chain setLimits after operator deploy. */
  perTxCap: bigint;
  periodCap: bigint;
  periodSeconds: number;
};

/** Arc Testnet identity registry addresses (docs.arc.io/arc/references/contract-addresses.md). */
export type Erc8004Registries = {
  identity: Address;
  reputation: Address;
  validation: Address;
};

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
  erc8004?: Erc8004Registries;
  agentProfile?: AgentProfile;
  spendPolicy?: SpendPolicyConfig;
};