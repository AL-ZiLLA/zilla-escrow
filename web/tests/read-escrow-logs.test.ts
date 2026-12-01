import test from 'node:test';
import assert from 'node:assert/strict';
import type { Address } from 'viem';
import { MAX_LOG_BLOCK_SPAN, getLogsInWindows } from '../src/lib/escrow/log-windows';
import { readEscrowLogs, type EscrowPublicClient } from '../src/lib/escrow/onchain';

const ESCROW = '0x2d1C0fd2fB406369439702aCbac497FA7C894aD3' as Address;

function rangeTooLarge(from: bigint, to: bigint | 'latest') {
  const span = to === 'latest' ? 50_000n : to - from;
  if (span > 10_000n) {
    const err = new Error('requested range too large') as Error & { code: number };
    err.code = -32012;
    throw err;
  }
}

test('getLogsInWindows never requests a span wider than MAX_LOG_BLOCK_SPAN', async () => {
  const requests: { fromBlock: bigint; toBlock: bigint }[] = [];
  const tip = 75_120_000n;
  const client = {
    getBlockNumber: async () => tip,
    getLogs: async (args: { fromBlock: bigint; toBlock: bigint | 'latest' }) => {
      const to = args.toBlock === 'latest' ? tip : args.toBlock;
      rangeTooLarge(args.fromBlock, to);
      requests.push({ fromBlock: args.fromBlock, toBlock: to });
      return [{ blockNumber: to, topics: [], data: '0x' }];
    },
  };
  const from = 75_108_574n;
  const { logs, partial } = await getLogsInWindows(client, { address: ESCROW, fromBlock: from });
  assert.equal(partial, false);
  assert.ok(logs.length > 0);
  for (const r of requests) {
    assert.ok(r.toBlock - r.fromBlock <= MAX_LOG_BLOCK_SPAN);
  }
  assert.ok(requests.length > 1, 'wide history must use multiple windows');
});

test('readEscrowLogs marks partial when a window hits -32012', async () => {
  const tip = 75_200_000n;
  let call = 0;
  const client = {
    getBlockNumber: async () => tip,
    getLogs: async (args: { fromBlock: bigint; toBlock: bigint | 'latest' }) => {
      call += 1;
      const to = args.toBlock === 'latest' ? tip : args.toBlock;
      if (call === 2) {
        const err = new Error('requested range too large') as Error & { code: number };
        err.code = -32012;
        throw err;
      }
      rangeTooLarge(args.fromBlock, to);
      return [];
    },
    waitForTransactionReceipt: async () => {
      throw new Error('not used');
    },
    readContract: async () => {
      throw new Error('not used');
    },
  };
  const result = await readEscrowLogs(client as EscrowPublicClient, ESCROW, 75_108_574n);
  assert.equal(result.partial, true);
  assert.deepEqual(result.events, []);
});

test('getLogsInWindows retries -32005 then completes', async () => {
  const tip = 75_108_600n;
  let attempts = 0;
  const client = {
    getBlockNumber: async () => tip,
    getLogs: async () => {
      attempts += 1;
      if (attempts === 1) {
        const err = new Error('rate limit exceeded') as Error & { code: number };
        err.code = -32005;
        throw err;
      }
      return [{ blockNumber: tip }];
    },
  };
  const { logs, partial } = await getLogsInWindows(client, { address: ESCROW, fromBlock: tip - 100n });
  assert.equal(partial, false);
  assert.equal(logs.length, 1);
  assert.ok(attempts >= 2);
});

test('readEscrowLogs success after rate-limit retries', async () => {
  const tip = 75_108_600n;
  const client = {
    getBlockNumber: async () => tip,
    getLogs: async () => {
      const err = new Error('rate limit exceeded') as Error & { code: number };
      err.code = -32005;
      throw err;
    },
    waitForTransactionReceipt: async () => {
      throw new Error('not used');
    },
    readContract: async () => {
      throw new Error('not used');
    },
  } as EscrowPublicClient;

  let call = 0;
  (client as { getLogs: typeof client.getLogs }).getLogs = async () => {
    call += 1;
    if (call < 2) {
      const err = new Error('rate limit exceeded') as Error & { code: number };
      err.code = -32005;
      throw err;
    }
    return [];
  };

  const result = await readEscrowLogs(client, ESCROW, tip - 50n);
  assert.equal(result.partial, false);
});