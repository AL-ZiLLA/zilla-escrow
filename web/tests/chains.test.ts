import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAINS, defaultChain, enabledChains, explorerTx, getChain } from '../src/lib/chains/config';
import { createChainRegistry } from '../src/lib/chains/registry';
import { usesNetworkListMode } from '../src/lib/chains/networkUi';

const TEST_B: (typeof CHAINS)[number] = {
  chainId: 999999,
  name: 'Test Chain B',
  rpcEnvVar: 'NEXT_PUBLIC_RPC_TEST_B',
  publicRpcFallback: 'http://127.0.0.1:9999',
  explorer: 'https://example.test/explorer',
  nativeCurrency: { name: 'Test', symbol: 'TST', decimals: 18 },
  usdc: { address: '0x1111111111111111111111111111111111111111', decimals: 6, symbol: 'USDC' },
  escrow: { address: '0x2222222222222222222222222222222222222222', version: 'test' },
  priorVersions: [],
  faucets: { usdc: 'https://example.test/faucet', eth: null },
  preparedAgreementId: null,
  timeoutEnabled: false,
  enabled: true,
};

test('shipped config exposes exactly one enabled chain', () => {
  const enabled = enabledChains();
  assert.equal(enabled.length, 1);
  assert.equal(enabled[0]!.chainId, 421614);
  assert.equal(enabled[0]!.enabled, true);
});

test('default chain matches Arbitrum Sepolia registry entry', () => {
  const chain = defaultChain();
  assert.equal(chain.name, 'Arbitrum Sepolia');
  assert.equal(chain.rpcEnvVar, 'NEXT_PUBLIC_RPC_ARBITRUM_SEPOLIA');
  assert.ok(chain.escrow.address);
});

test('explorer helpers build URLs from chain config', () => {
  const chain = defaultChain();
  const hash = '0x' + 'ab'.repeat(32);
  assert.equal(explorerTx(chain.chainId, hash), `${chain.explorer}/tx/${hash}`);
});

test('AC14: second enabled chain works through config registry only', () => {
  const arbitrum = CHAINS[0]!;
  const registry = createChainRegistry([arbitrum, TEST_B]);
  assert.equal(registry.enabledChains().length, 2);
  assert.equal(registry.getChain(999999)?.name, 'Test Chain B');
  assert.equal(registry.defaultChain().chainId, 421614);
  assert.equal(
    registry.explorerTx(999999, '0xabc'),
    'https://example.test/explorer/tx/0xabc',
  );
  assert.equal(registry.isEnabledChain(999999), true);
  assert.equal(registry.isEnabledChain(31337), false);
  assert.equal(registry.getChain(31337), undefined);
  assert.ok(getChain(421614));
  assert.equal(usesNetworkListMode(registry.enabledChains().length), true);
  assert.equal(usesNetworkListMode(1), false);
});