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

type AgentSetReader = Pick<PublicClient, 'getContractEvents'>;

export async function fetchAgentSetFromChain(
  publicClient: AgentSetReader,
  chain: ChainConfig,
  agreementId: bigint,
): Promise<AgentSetBinding | null> {
  if (!chain.escrow.address || chain.escrow.deployBlock === undefined) return null;
  const logs = await publicClient.getContractEvents({
    address: chain.escrow.address,
    abi: escrowAbi,
    eventName: 'AgentSet',
    args: { agreementId },
    fromBlock: chain.escrow.deployBlock,
    toBlock: 'latest',
  });
  if (!logs.length) return null;
  const latest = logs[logs.length - 1]!;
  const agent = latest.args.agent as Address;
  const identityId = latest.args.agentIdentityId ?? 0n;
  return { agent, identityId };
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
  const agent = configBinding?.agent ?? chainBinding?.agent ?? null;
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