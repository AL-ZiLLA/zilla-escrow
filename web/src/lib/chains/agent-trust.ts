import type { Address } from 'viem';
import type { ChainConfig } from './types';

export function circleWalletChipVisible(chain: ChainConfig, agentAddress: Address | null | undefined): boolean {
  const profile = chain.agentProfile;
  if (!profile || profile.kind !== 'circle-wallet' || !agentAddress) return false;
  return profile.address.toLowerCase() === agentAddress.toLowerCase();
}

export function erc8004ChipEligible(
  chain: ChainConfig,
  agentAddress: Address | null | undefined,
  agentIdentityId: bigint | null | undefined,
): boolean {
  if (!chain.erc8004?.identity) return false;
  if (!agentIdentityId || agentIdentityId === 0n) return false;
  if (!agentAddress) return false;
  return circleWalletChipVisible(chain, agentAddress);
}

export function identityExplorerUrl(chain: ChainConfig, tokenId: bigint): string | null {
  if (!chain.erc8004?.identity) return null;
  return `${chain.explorer}/token/${chain.erc8004.identity}/instance/${tokenId}`;
}