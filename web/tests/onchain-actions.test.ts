import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approveUsdc,
  fundMilestone,
  releaseMilestone,
  submitProof,
  openDispute,
  createAgreement,
} from '../src/lib/escrow/onchain';
import { mapWriteError } from '../src/lib/escrow/errors';

test('onchain exports expose contract write helpers', () => {
  assert.equal(typeof approveUsdc, 'function');
  assert.equal(typeof fundMilestone, 'function');
  assert.equal(typeof releaseMilestone, 'function');
  assert.equal(typeof submitProof, 'function');
  assert.equal(typeof openDispute, 'function');
  assert.equal(typeof createAgreement, 'function');
});

test('mapWriteError maps wallet rejection', () => {
  assert.match(mapWriteError(new Error('User rejected the request')), /cancelled/i);
});

test('approveUsdc encodes and sends via wallet mock', async () => {
  let sent: { to: string; data: string } | undefined;
  const wallet = {
    chain: undefined,
    sendTransaction: async (args: { to: string; data: string }) => {
      sent = { to: args.to, data: args.data };
      return `0x${'11'.repeat(32)}` as `0x${string}`;
    },
  };
  const publicClient = {
    waitForTransactionReceipt: async () => ({
      status: 'success',
      blockNumber: 42n,
    }),
  };
  const chain = {
    chainId: 421614,
    usdc: { address: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', decimals: 6, symbol: 'USDC' },
    escrow: { address: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', version: 'v4' },
  };
  const receipt = await approveUsdc(
    wallet,
    publicClient as never,
    chain as never,
    '0xcccccccccccccccccccccccccccccccccccccccc',
    5_000_000n,
  );
  assert.ok(sent);
  assert.equal(sent?.to, chain.usdc.address);
  assert.equal(receipt.blockNumber, 42n);
});