import type { Address } from 'viem';

/** Arc Testnet RPC rejects eth_getLogs wider than ~10k blocks; stay under that. */
export const MAX_LOG_BLOCK_SPAN = 9000n;

const LOG_READ_MAX_ATTEMPTS = 4;
const ARC_RATE_LIMIT = -32005;

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function isRateLimitError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === ARC_RATE_LIMIT;
}

export type WindowedLogClient = {
  getLogs: (args: {
    address: Address;
    fromBlock: bigint;
    toBlock: bigint | 'latest';
  }) => Promise<readonly unknown[]>;
  getBlockNumber: () => Promise<bigint>;
};

export async function getLogsInWindows(
  client: WindowedLogClient,
  params: { address: Address; fromBlock: bigint; toBlock?: bigint | 'latest' },
): Promise<{ logs: unknown[]; partial: boolean }> {
  const latest =
    params.toBlock === undefined || params.toBlock === 'latest'
      ? await client.getBlockNumber()
      : params.toBlock;

  const collected: unknown[] = [];
  let cursor = params.fromBlock;
  let partial = false;

  while (cursor <= latest) {
    const windowEnd =
      cursor + MAX_LOG_BLOCK_SPAN - 1n <= latest ? cursor + MAX_LOG_BLOCK_SPAN - 1n : latest;
    try {
      let chunk: readonly unknown[] | null = null;
      for (let attempt = 0; attempt < LOG_READ_MAX_ATTEMPTS; attempt++) {
        try {
          chunk = await client.getLogs({
            address: params.address,
            fromBlock: cursor,
            toBlock: windowEnd,
          });
          break;
        } catch (error) {
          if (!isRateLimitError(error) || attempt === LOG_READ_MAX_ATTEMPTS - 1) throw error;
          await sleep(200 * 2 ** attempt);
        }
      }
      collected.push(...(chunk ?? []));
    } catch {
      partial = true;
      break;
    }
    if (windowEnd >= latest) break;
    cursor = windowEnd + 1n;
  }

  return { logs: collected, partial };
}