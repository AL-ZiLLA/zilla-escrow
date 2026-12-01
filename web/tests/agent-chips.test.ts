import test from 'node:test';
import assert from 'node:assert/strict';
import type { Address } from 'viem';
import type { ChainConfig } from '../src/lib/chains/types';
import {
  circleWalletChipVisible,
  erc8004ChipEligible,
  identityExplorerUrl,
} from '../src/lib/chains/agent-trust';

const base: ChainConfig = {
  chainId: 5042002,
  name: 'Arc Testnet',
  rpcEnvVar: 'NEXT_PUBLIC_RPC_ARC_TESTNET',
  publicRpcFallback: 'https://rpc.testnet.arc.io',
  explorer: 'https://explorer.testnet.arc.io',
  nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
  usdc: { address: '0x3600000000000000000000000000000000000000', decimals: 6, symbol: 'USDC' },
  escrow: { address: '0x2d1C0fd2fB406369439702aCbac497FA7C894aD3', version: 'v4' },
  priorVersions: [],
  faucets: { usdc: 'https://faucet.circle.com/', eth: null },
  preparedAgreementId: 1n,
  timeoutEnabled: true,
  enabled: true,
  erc8004: {
    identity: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
    reputation: '0x8004B663056A597Dffe9eCcC1965A193B7388713',
    validation: '0x8004Cb1BF31DAf7788923b405b754f57acEB4272',
  },
};

const agent = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as Address;

test('no profile: chips hidden', () => {
  assert.equal(circleWalletChipVisible(base, agent), false);
  assert.equal(erc8004ChipEligible(base, agent, 1n), false);
});

test('matching profile: circle chip eligible', () => {
  const chain: ChainConfig = {
    ...base,
    agentProfile: { address: agent, kind: 'circle-wallet', erc8004AgentId: 7n },
  };
  assert.equal(circleWalletChipVisible(chain, agent), true);
  assert.equal(erc8004ChipEligible(chain, agent, 7n), true);
  const url = identityExplorerUrl(chain, 7n);
  assert.ok(url?.includes('/token/0x8004A818'));
});

test('mismatching agent address: erc8004 not eligible', () => {
  const chain: ChainConfig = {
    ...base,
    agentProfile: { address: agent, kind: 'circle-wallet' },
  };
  assert.equal(circleWalletChipVisible(chain, '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'), false);
});

test('zero identity id: erc8004 not eligible', () => {
  const chain: ChainConfig = {
    ...base,
    agentProfile: { address: agent, kind: 'circle-wallet' },
  };
  assert.equal(erc8004ChipEligible(chain, agent, 0n), false);
});