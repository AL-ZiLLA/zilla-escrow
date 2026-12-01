import type { Hex } from '@/lib/escrow/design-model';

export type ActivityRow = {
  id: string;
  event: string;
  txHash: Hex;
  blockNumber: bigint;
};

export function formatLogRow(eventName: string, txHash: Hex, blockNumber: bigint): ActivityRow {
  return { id: `${txHash}-${eventName}`, event: eventName, txHash, blockNumber };
}