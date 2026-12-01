import test from 'node:test';
import assert from 'node:assert/strict';
import type { Address } from 'viem';
import type { ChainConfig } from '../src/lib/chains/types';
import {
  agentBindingFromConfig,
  agentIdentityIdFromConfig,
  ARC_LOG_RANGE_MAX,
  ARC_LOG_RANGE_TOO_LARGE,
  fetchAgentSetFromChain,
  logRangeExceedsArcLimit,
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

const SCA = '0xE74AAA72a56eb4B10e059579313D7a999Ac0f150' as Address;
const LIVE_IDENTITY = 898346n;
const LIVE_CHAIN: ChainConfig = {
  ...CHAIN,
  escrow: { ...CHAIN.escrow, deployBlock: 75108574n },
  preparedAgreementId: 2n,
  agentProfile: { address: SCA, kind: 'circle-wallet', erc8004AgentId: LIVE_IDENTITY },
};

function rangeError() {
  const err = Object.assign(new Error('requested range too large'), { code: ARC_LOG_RANGE_TOO_LARGE });
  return err;
}

function span(fromBlock: bigint | number | string | undefined, toBlock: bigint | number | string | undefined, latest = 76120000n): bigint {
  const from = BigInt(fromBlock ?? 0);
  const to = toBlock === 'latest' || toBlock === undefined ? latest : BigInt(toBlock);
  return to < from ? 0n : to - from + 1n;
}

/** Client whose log reads throw -32012 for spans >10,000 and succeed for small ones. */
function mockArcClient(opts: { latest?: bigint; agreementAgent?: Address } = {}) {
  const latest = opts.latest ?? 76120000n;
  const agreementAgent = opts.agreementAgent ?? SCA;
  const logCalls: { fromBlock: unknown; toBlock: unknown }[] = [];
  const client = {
    logCalls,
    getBlockNumber: async () => latest,
    getContractEvents: async (args: { fromBlock?: bigint | number | string; toBlock?: bigint | number | string }) => {
      logCalls.push({ fromBlock: args.fromBlock, toBlock: args.toBlock });
      if (span(args.fromBlock, args.toBlock, latest) > ARC_LOG_RANGE_MAX) throw rangeError();
      return [{ args: { agent: agreementAgent, agentIdentityId: LIVE_IDENTITY, agreementId: 2n } }];
    },
    readContract: async (args: { functionName: string; args?: readonly unknown[] }) => {
      if (args.functionName === 'getAgreement') {
        return { agent: agreementAgent };
      }
      throw new Error(`unexpected readContract ${args.functionName}`);
    },
  };
  return client as typeof client & Parameters<typeof fetchAgentSetFromChain>[0];
}

test('fetchAgentSetFromChain reads getAgreement.agent and config erc8004AgentId', async () => {
  const client = mockArcClient();
  const binding = await fetchAgentSetFromChain(client, LIVE_CHAIN, 2n);
  assert.deepEqual(binding, { agent: SCA, identityId: LIVE_IDENTITY });
  assert.equal(client.logCalls.length, 0);
});

test('fetchAgentSetFromChain still resolves SCA and 898346 when wide log reads throw -32012', async () => {
  const latest = 76120000n;
  const deploy = 75108574n;
  assert.equal(logRangeExceedsArcLimit(deploy, latest), true);
  assert.equal(logRangeExceedsArcLimit(latest - 8_999n, latest), false);

  const client = mockArcClient({ latest });
  // A deploy-to-latest query, as the previous implementation did, is rejected.
  await assert.rejects(
    () =>
      client.getContractEvents({
        fromBlock: deploy,
        toBlock: 'latest',
      }),
    (err: Error & { code?: number }) => err.code === ARC_LOG_RANGE_TOO_LARGE && /requested range too large/.test(err.message),
  );
  // A window inside the 10,000-block limit succeeds.
  const small = await client.getContractEvents({ fromBlock: latest - 8_999n, toBlock: latest });
  assert.equal(small[0]?.args.agent, SCA);

  const logsBeforeFetch = client.logCalls.length;
  const binding = await fetchAgentSetFromChain(client, LIVE_CHAIN, 2n);
  assert.equal(binding?.agent, SCA);
  assert.equal(binding?.identityId, LIVE_IDENTITY);
  const merged = mergeAgentBinding(agentBindingFromConfig(LIVE_CHAIN), binding);
  assert.equal(merged.agent, SCA);
  assert.equal(merged.identityId, LIVE_IDENTITY);
  // The binding path must not issue a too-wide (or any) log query.
  const fetchLogCalls = client.logCalls.slice(logsBeforeFetch);
  assert.equal(fetchLogCalls.length, 0);
});

test('fetchAgentSetFromChain returns null for a zero agent', async () => {
  const client = mockArcClient({ agreementAgent: '0x0000000000000000000000000000000000000000' as Address });
  const binding = await fetchAgentSetFromChain(client, LIVE_CHAIN, 2n);
  assert.equal(binding, null);
});

test('agentBindingFromConfig', () => {
  assert.equal(agentBindingFromConfig(CHAIN), null);
  const b = agentBindingFromConfig({
    ...CHAIN,
    agentProfile: { address: AGENT_A, kind: 'circle-wallet', erc8004AgentId: 3n },
  });
  assert.deepEqual(b, { agent: AGENT_A, identityId: 3n });
});