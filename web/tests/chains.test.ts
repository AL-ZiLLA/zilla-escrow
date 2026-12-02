import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAINS, defaultChain, enabledChains, explorerTx, getChain } from '../src/lib/chains/config';
import { createChainRegistry } from '../src/lib/chains/registry';
import { usesNetworkListMode, withChain } from '../src/lib/chains/networkUi';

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

test('shipped config exposes two enabled testnets with Arc first', () => {
  const enabled = enabledChains();
  assert.equal(enabled.length, 2);
  assert.equal(enabled[0]!.chainId, 5042002);
  assert.equal(enabled[1]!.chainId, 421614);
  assert.equal(enabled[0]!.enabled, true);
  assert.equal(enabled[1]!.enabled, true);
  assert.ok(usesNetworkListMode(enabled.length));
});

test('default chain is official Arc Testnet v4', () => {
  const chain = defaultChain();
  assert.equal(chain.name, 'Arc Testnet');
  assert.equal(chain.chainId, 5042002);
  assert.equal(chain.rpcEnvVar, 'NEXT_PUBLIC_RPC_ARC_TESTNET');
  assert.equal(chain.publicRpcFallback, 'https://rpc.testnet.arc.io');
  assert.equal(chain.explorer, 'https://explorer.testnet.arc.io');
  assert.equal(chain.escrow.address, '0x2d1C0fd2fB406369439702aCbac497FA7C894aD3');
  assert.equal(chain.escrow.version, 'v4');
  assert.equal(chain.escrow.deployBlock, 75108574n);
  // Agreement 3 (operator run 2026-12-01): unfunded demo agreement, Circle SCA agent, ERC-8004 id 898346 in config.
  assert.equal(chain.preparedAgreementId, 3n);
  assert.equal(chain.agentProfile?.address, '0xE74AAA72a56eb4B10e059579313D7a999Ac0f150');
  assert.equal(chain.agentProfile?.kind, 'circle-wallet');
  assert.equal(chain.agentProfile?.erc8004AgentId, 898346n);
  assert.equal(chain.agentProfile?.gasStationVerified, true);
  assert.equal(chain.timeoutEnabled, true);
  assert.equal(chain.usdc.address, '0x3600000000000000000000000000000000000000');
  assert.equal(chain.usdc.decimals, 6);
  assert.equal(chain.nativeCurrency.symbol, 'USDC');
  assert.equal(chain.nativeCurrency.decimals, 18);
  assert.equal(chain.faucets.eth, null);
  assert.equal(chain.faucets.usdc, 'https://faucet.circle.com/');
  assert.equal(chain.priorVersions.length, 0);
  assert.equal(chain.erc8004?.identity, '0x8004A818BFB912233c491871b3d84c89A494BD9e');
});

test('Arbitrum Sepolia v4 remains selectable and unchanged', () => {
  const chain = getChain(421614);
  assert.ok(chain);
  assert.equal(chain.name, 'Arbitrum Sepolia');
  assert.equal(chain.escrow.address, '0xdA7e70C3D757B9156B0fead667C4bC6ce8873d79');
  assert.equal(chain.escrow.version, 'v4');
  assert.equal(chain.escrow.deployBlock, 334254242n);
  assert.equal(chain.preparedAgreementId, 1n);
  assert.equal(chain.timeoutEnabled, true);
  assert.equal(chain.priorVersions[0]?.escrow, '0x0f5d52bbabf08ee90dd349e11fcbc3cae6fb3eed');
  assert.equal(chain.usdc.address, '0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d');
  assert.equal(chain.nativeCurrency.symbol, 'ETH');
  assert.equal(chain.enabled, true);
});

test('no mainnet chain is shipped', () => {
  for (const chain of CHAINS) {
    assert.notEqual(chain.chainId, 5042);
    assert.notEqual(chain.chainId, 1);
    assert.ok(!chain.publicRpcFallback.includes('rpc.mainnet.arc.io'));
    assert.ok(!chain.explorer.includes('://explorer.arc.io'));
  }
});

test('explorer helpers build URLs from chain config', () => {
  const chain = defaultChain();
  const hash = '0x' + 'ab'.repeat(32);
  assert.equal(explorerTx(chain.chainId, hash), `${chain.explorer}/tx/${hash}`);
  const sepolia = getChain(421614)!;
  assert.equal(explorerTx(sepolia.chainId, hash), `${sepolia.explorer}/tx/${hash}`);
});

test('withChain fills network and gas token copy', () => {
  assert.equal(
    withChain('Switch to {network}. Gas is test {gasToken}.', defaultChain()),
    'Switch to Arc Testnet. Gas is test USDC.',
  );
});

test('AC14: additional enabled chain works through config registry only', () => {
  const arc = CHAINS[0]!;
  const registry = createChainRegistry([arc, TEST_B]);
  assert.equal(registry.enabledChains().length, 2);
  assert.equal(registry.getChain(999999)?.name, 'Test Chain B');
  assert.equal(registry.defaultChain().chainId, 5042002);
  assert.equal(registry.explorerTx(999999, '0xabc'), 'https://example.test/explorer/tx/0xabc');
  assert.equal(registry.isEnabledChain(999999), true);
  assert.equal(registry.isEnabledChain(31337), false);
  assert.equal(registry.getChain(31337), undefined);
  assert.ok(getChain(421614));
  assert.equal(usesNetworkListMode(registry.enabledChains().length), true);
  assert.equal(usesNetworkListMode(1), false);
});

test('Arc Testnet spendPolicy matches C2 caps; Arbitrum Sepolia has none', () => {
  const arc = getChain(5042002);
  assert.ok(arc);
  assert.equal(arc.spendPolicy?.address, '0x42650294cBcD5FE88B06198CebA89C7fC81a3FeE');
  assert.equal(
    arc.spendPolicy?.explorer,
    'https://explorer.testnet.arc.io/address/0x42650294cBcD5FE88B06198CebA89C7fC81a3FeE',
  );
  assert.equal(arc.spendPolicy?.perTxCap, 1000000n);
  assert.equal(arc.spendPolicy?.periodCap, 2000000n);
  assert.equal(arc.spendPolicy?.periodSeconds, 86400);
  const sepolia = getChain(421614);
  assert.ok(sepolia);
  assert.equal(sepolia.spendPolicy, undefined);
});
