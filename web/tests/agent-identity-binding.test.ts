import test from 'node:test';
import assert from 'node:assert/strict';
import type { Address } from 'viem';
import type { ChainConfig } from '../src/lib/chains/types';
import {
  agentBindingFromConfig,
  agentIdentityIdFromConfig,
  fetchAgentSetFromChain,
  mergeAgentBinding,
  mergeAgentIdentityId,
} from '../src/lib/chains/agent-identity';
import { circleWalletChipVisible } from '../src/lib/chains/agent-trust';

const CHAIN: ChainConfig = {
  chainId: 5042002,
  name: 'Arc Testnet',
  rpcEnvVar: 'NEXT_PUBLIC_RPC_ARC_TESTNET',
  publicRpcFallback: 'https://rpc.testnet.arc.io',
  explorer: 'https://explorer.testnet.arc.io',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
  usdc: { address: '0x3600000000000000000000000000000000000000', decimals: 6, symbol: 'USDC' },
  escrow: { address: '0x2d1C0fd2fB406369439702aCbac497FA7C894aD3', version: 'v4', deployBlock: 1n },
  priorVersions: [],
  faucets: { usdc: 'https://faucet.circle.com/', eth: null },
  preparedAgreementId: 1n,
  timeoutEnabled: true,
  enabled: true,
};

const AGENT_A = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as Address;
const AGENT_B = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' as Address;

test('agentIdentityIdFromConfig returns profile id only when non-zero', () => {
  const withProfile: ChainConfig = {
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 9n },
  };
  assert.equal(agentIdentityIdFromConfig(withProfile), 9n);
  assert.equal(agentIdentityIdFromConfig(CHAIN), null);
});

test('mergeAgentIdentityId prefers config over chain', () => {
  assert.equal(mergeAgentIdentityId(5n, 9n), 5n);
  assert.equal(mergeAgentIdentityId(null, 9n), 9n);
  assert.equal(mergeAgentIdentityId(0n, 9n), 9n);
});

test('mergeAgentBinding uses latest AgentSet agent and merged identity id', () => {
  const merged = mergeAgentBinding(
    { agent: AGENT_A, identityId: 0n },
    { agent: AGENT_B, identityId: 7n },
  );
  assert.equal(merged.agent, AGENT_B);
  assert.equal(merged.identityId, 7n);
});

test('circleWalletChipVisible: profile X vs AgentSet Y hides chip', () => {
  const chain: ChainConfig = {
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 1n },
  };
  assert.equal(circleWalletChipVisible(chain, AGENT_B), false);
});

test('circleWalletChipVisible: profile X vs AgentSet X shows chip', () => {
  const chain: ChainConfig = {
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 1n },
  };
  assert.equal(circleWalletChipVisible(chain, AGENT_A), true);
});

test('circleWalletChipVisible: no AgentSet agent hides chip', () => {
  const chain: ChainConfig = {
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 1n },
  };
  assert.equal(circleWalletChipVisible(chain, null), false);
});

test('fetchAgentSetFromChain returns latest AgentSet log', async () => {
  const calls: unknown[] = [];
  const publicClient = {
    getContractEvents: async (args: unknown) => {
      calls.push(args);
      return [
        {
          args: { agent: AGENT_A, agentIdentityId: 1n, agreementId: 1n },
        },
        {
          args: { agent: AGENT_B, agentIdentityId: 42n, agreementId: 1n },
        },
      ];
    },
  } as unknown as Parameters<typeof fetchAgentSetFromChain>[0];
  const binding = await fetchAgentSetFromChain(publicClient, CHAIN, 1n);
  assert.deepEqual(binding, { agent: AGENT_B, identityId: 42n });
  assert.equal((calls[0] as { eventName: string }).eventName, 'AgentSet');
});

test('agentBindingFromConfig', () => {
  assert.equal(agentBindingFromConfig(CHAIN), null);
  const b = agentBindingFromConfig({
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 3n },
  });
  assert.deepEqual(b, { agent: AGENT_A, identityId: 3n });
});