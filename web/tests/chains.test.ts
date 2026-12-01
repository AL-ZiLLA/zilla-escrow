import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAINS, defaultChain, explorerTx, explorerAddress, enabledChains } from '../src/lib/chains/config';
import { createChainRegistry } from '../src/lib/chains/registry';

test('shipped config exposes exactly one enabled chain', () => {
  const enabled = enabledChains();
  assert.equal(enabled.length, 1);
  assert.equal(enabled[0]!.chainId, 421614);
  assert.equal(enabled[0]!.usdc.symbol, 'USDC');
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
  const addr = '0x' + '12'.repeat(20);
  assert.equal(explorerTx(chain.chainId, hash), `${chain.explorer}/tx/${hash}`);
  assert.equal(explorerAddress(chain.chainId, addr), `${chain.explorer}/address/${addr}`);
});

test('registry rejects multiple enabled chains in non-shipped builds', () => {
  const bad = createChainRegistry([
    ...CHAINS,
    { ...CHAINS[0]!, chainId: 31337, enabled: true },
  ]);
  assert.throws(() => bad.defaultChain());
});