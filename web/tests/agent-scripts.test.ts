import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeFunctionData, parseAbi } from 'viem';
import {
  assertArcTestnetChainId,
  assertArcTestnetCircleCode,
  ARC_TESTNET_CHAIN_ID,
  isRefusedChainId,
} from '../scripts/agent/lib/chain-guard';
import { encodeIdentityRegister, encodeSetAgent, encodeSubmitProof } from '../scripts/agent/lib/calldata';
import { encodeSpend } from '../scripts/agent/lib/spend-calldata';
import { assertTestnetApiKey, missingCredentialMessage } from '../scripts/agent/lib/credentials';
import { IDENTITY_REGISTRY } from '../scripts/agent/lib/constants';
import { buildCreateAgentWalletDryRunBody } from '../scripts/agent/lib/create-wallet-body';

test('chain guard accepts Arc Testnet only', () => {
  assert.doesNotThrow(() => assertArcTestnetChainId(5042002));
  assert.doesNotThrow(() => assertArcTestnetCircleCode('ARC-TESTNET'));
  for (const id of [5042, 421614, 1, 42161]) {
    assert.throws(() => assertArcTestnetChainId(id));
    assert.equal(isRefusedChainId(id), true);
  }
  assert.equal(isRefusedChainId(5042002), false);
  assert.throws(() => assertArcTestnetCircleCode('ARC'));
  assert.throws(() => assertArcTestnetCircleCode('ARB'));
});

test('submitProof calldata matches escrow ABI', () => {
  // contracts/src/ZillaEscrow.sol submitProof(uint256,uint256,bytes32,string)
  const expected = encodeFunctionData({
    abi: parseAbi(['function submitProof(uint256,uint256,bytes32,string)']),
    functionName: 'submitProof',
    args: [1n, 0n, `0x${'11'.repeat(32)}`, 'uri://proof'],
  });
  assert.equal(
    encodeSubmitProof(1n, 0n, `0x${'11'.repeat(32)}`, 'uri://proof'),
    expected,
  );
});

test('setAgent calldata matches escrow ABI', () => {
  const agent = '0x1111111111111111111111111111111111111111';
  const expected = encodeFunctionData({
    abi: parseAbi(['function setAgent(uint256,address,uint256)']),
    functionName: 'setAgent',
    args: [2n, agent, 42n],
  });
  assert.equal(encodeSetAgent(2n, agent, 42n), expected);
});

test('register calldata matches Arc tutorial register(string)', () => {
  // https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md
  const uri = 'https://example.test/agent.json';
  const expected = encodeFunctionData({
    abi: parseAbi(['function register(string)']),
    functionName: 'register',
    args: [uri],
  });
  assert.equal(encodeIdentityRegister(uri), expected);
  assert.equal(IDENTITY_REGISTRY, '0x8004A818BFB912233c491871b3d84c89A494BD9e');
});

test('credential guard names variables not values', () => {
  const msg = missingCredentialMessage();
  assert.match(msg, /CIRCLE_API_KEY/);
  assert.match(msg, /CIRCLE_ENTITY_SECRET/);
  assert.doesNotThrow(() => assertTestnetApiKey('TEST_API_KEY:abc:secret'));
  assert.throws(() => assertTestnetApiKey('LIVE_API_KEY:NOT-A-REAL-KEY:NOT-A-REAL-SECRET'));
  assert.equal(ARC_TESTNET_CHAIN_ID, 5042002);
});

test('create-wallet dry-run body is SCA on ARC-TESTNET', () => {
  const body = buildCreateAgentWalletDryRunBody('Zilla delivery agent (Arc Testnet)');
  assert.equal(body.wallets.accountType, 'SCA');
  assert.deepEqual(body.wallets.blockchains, ['ARC-TESTNET']);
});

test('spend calldata matches AgentSpendPolicy ABI', () => {
  const to = '0x2222222222222222222222222222222222222222';
  const ref = `0x${'aa'.repeat(32)}` as const;
  const expected = encodeFunctionData({
    abi: parseAbi(['function spend(address,uint256,bytes32)']),
    functionName: 'spend',
    args: [to, 1_000_000n, ref],
  });
  assert.equal(encodeSpend(to, 1_000_000n, ref), expected);
});