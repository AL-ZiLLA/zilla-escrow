import { defaultChain, explorerAddress, explorerTx, getChain } from '@/lib/chains/config';
import { isRecorded } from '@/lib/escrow/deployment';

export type HashValueKind = 'hash' | 'tx' | 'address';
export type HashValueSource = 'fixture' | 'chain';

export type HashValueDisplay = {
  sample: boolean;
  linkable: boolean;
  href: string | null;
  explorerLabel: string;
};

function explorerProductName(chainId: number): string {
  const chain = getChain(chainId) ?? defaultChain();
  if (chain.chainId === 5042002) return 'Arc Testnet explorer';
  if (chain.chainId === 421614) return 'Arbiscan';
  return `${chain.name} explorer`;
}

/** Pure display policy for HashValue (unit-tested). */
export function resolveHashValueDisplay(input: {
  value: string;
  kind: HashValueKind;
  source?: HashValueSource;
  chainId?: number;
}): HashValueDisplay {
  const chainId = input.chainId ?? defaultChain().chainId;
  const explorerLabel = explorerProductName(chainId);
  const isHex = input.value.startsWith('0x');

  if (input.kind === 'hash') {
    return { sample: false, linkable: false, href: null, explorerLabel };
  }

  if (input.source === 'chain' && isHex) {
    const href =
      input.kind === 'tx'
        ? explorerTx(chainId, input.value as `0x${string}`)
        : explorerAddress(chainId, input.value as `0x${string}`);
    return { sample: false, linkable: true, href, explorerLabel };
  }

  const linkable = isRecorded(input.value);
  const sample = !linkable && isHex;
  const href = linkable
    ? input.kind === 'tx'
      ? explorerTx(chainId, input.value as `0x${string}`)
      : explorerAddress(chainId, input.value as `0x${string}`)
    : null;
  return { sample, linkable, href, explorerLabel };
}