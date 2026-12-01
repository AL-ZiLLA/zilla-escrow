import type { Address, PublicClient } from 'viem';
import { escrowAbi } from '@/lib/abi';
import type { ChainConfig } from './types';

export type AgentSetBinding = {
  agent: Address;
  identityId: bigint;
};

/**
 * Operator config overrides (follow-up PR). Screenshot fixture is applied in {@link mergeAgentBindingWithFixture}, not here.
 */
export function agentBindingFromConfig(chain: ChainConfig): AgentSetBinding | null {
  const profile = chain.agentProfile;
  if (!profile || profile.kind !== 'circle-wallet') return null;
  return {
    agent: profile.address,
    identityId: profile.erc8004AgentId ?? 0n,
  };
}

/** @deprecated name kept for tests — use {@link agentBindingFromConfig}. */
export function agentIdentityIdFromConfig(chain: ChainConfig): bigint | null {
  const binding = agentBindingFromConfig(chain);
  if (!binding?.identityId || binding.identityId === 0n) return null;
  return binding.identityId;
}

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

/** RPC error returned by Arc Testnet when eth_getLogs spans more than ~10,000 blocks. */
export const ARC_LOG_RANGE_TOO_LARGE = -32012;
export const ARC_LOG_RANGE_MAX = 10_000n;

type AgentSetReader = Pick<PublicClient, 'readContract'> &
  Partial<Pick<PublicClient, 'getContractEvents' | 'getBlockNumber'>>;

/**
 * Resolve the agreement's agent without a deploy-block-to-latest log query.
 * Arc Testnet rejects eth_getLogs spans larger than ~10,000 blocks (-32012).
 * Preferred path: getAgreement(agreementId).agent, plus erc8004AgentId from config.
 */
export async function fetchAgentSetFromChain(
  publicClient: AgentSetReader,
  chain: ChainConfig,
  agreementId: bigint,
): Promise<AgentSetBinding | null> {
  if (!chain.escrow.address) return null;
  const agreement = (await publicClient.readContract({
    address: chain.escrow.address,
    abi: escrowAbi,
    functionName: 'getAgreement',
    args: [agreementId],
  })) as { agent?: Address };
  const agent = agreement?.agent;
  if (!agent || agent.toLowerCase() === ZERO_ADDRESS) return null;
  const identityId =
    chain.agentProfile?.kind === 'circle-wallet' &&
    chain.agentProfile.erc8004AgentId &&
    chain.agentProfile.erc8004AgentId > 0n
      ? chain.agentProfile.erc8004AgentId
      : 0n;
  return { agent, identityId };
}

/** True when a getLogs/getContractEvents window is wider than Arc Testnet allows. */
export function logRangeExceedsArcLimit(fromBlock: bigint, toBlock: bigint): boolean {
  if (toBlock < fromBlock) return false;
  return toBlock - fromBlock + 1n > ARC_LOG_RANGE_MAX;
}

/** @deprecated use {@link fetchAgentSetFromChain} */
export async function fetchAgentIdentityIdFromChain(
  publicClient: AgentSetReader,
  chain: ChainConfig,
  agreementId: bigint,
): Promise<bigint | null> {
  const binding = await fetchAgentSetFromChain(publicClient, chain, agreementId);
  if (!binding?.identityId || binding.identityId === 0n) return null;
  return binding.identityId;
}

export function mergeAgentIdentityId(configId: bigint | null, chainId: bigint | null): bigint | null {
  if (configId && configId > 0n) return configId;
  if (chainId && chainId > 0n) return chainId;
  return null;
}

export function mergeAgentBinding(
  configBinding: AgentSetBinding | null,
  chainBinding: AgentSetBinding | null,
): { agent: Address | null; identityId: bigint | null } {
  const agent = chainBinding?.agent ?? null;
  const identityId = mergeAgentIdentityId(
    configBinding?.identityId && configBinding.identityId > 0n ? configBinding.identityId : null,
    chainBinding?.identityId && chainBinding.identityId > 0n ? chainBinding.identityId : null,
  );
  return { agent, identityId };
}

export function resolveErc8004ChipAfterOwnerRead(input: {
  showErc8004Base: boolean;
  registryOwner: Address | null;
  agentAddress: Address | null;
  trustFixtureSkipRegistry: boolean;
}): boolean {
  if (!input.showErc8004Base || !input.agentAddress) return false;
  if (input.trustFixtureSkipRegistry) return true;
  if (input.registryOwner === null) return false;
  return input.registryOwner.toLowerCase() === input.agentAddress.toLowerCase();
}