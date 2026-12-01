import type { Address, PublicClient } from 'viem';
import { escrowAbi } from '@/lib/abi';
import type { ChainConfig } from './types';
import { resolveTrustScreenshotFixture } from './trust-screenshot-fixture';

/**
 * Config-first on-chain agent identity id; AgentSet events merged in {@link useAgentIdentityId}.
 */
export function agentIdentityIdFromConfig(chain: ChainConfig): bigint | null {
  const fromProfile = chain.agentProfile?.erc8004AgentId;
  if (fromProfile && fromProfile > 0n) return fromProfile;
  const fixture = resolveTrustScreenshotFixture();
  if (fixture?.erc8004AgentId && fixture.erc8004AgentId > 0n) return fixture.erc8004AgentId;
  return null;
}

type AgentSetReader = Pick<PublicClient, 'getContractEvents'>;

export async function fetchAgentIdentityIdFromChain(
  publicClient: AgentSetReader,
  chain: ChainConfig,
  agreementId: bigint,
): Promise<bigint | null> {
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
  const id = latest.args.agentIdentityId;
  if (id === undefined || id === 0n) return null;
  return id;
}

export function mergeAgentIdentityId(configId: bigint | null, chainId: bigint | null): bigint | null {
  if (configId && configId > 0n) return configId;
  if (chainId && chainId > 0n) return chainId;
  return null;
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