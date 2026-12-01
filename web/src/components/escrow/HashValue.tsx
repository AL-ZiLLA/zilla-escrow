'use client';
import { useState } from 'react';
import { short } from '@/lib/escrow/model';
import {
  resolveHashValueDisplay,
  type HashValueKind,
  type HashValueSource,
} from '@/lib/escrow/hash-value-display';
import { useWallet } from '@/lib/escrow/WalletProvider';

/**
 * Shows a hash or address. Fixture values get a visible "sample" chip unless source="chain".
 * Chain-read values (e.g. /activity events) link to the active testnet explorer.
 */
export function HashValue({
  value,
  kind = 'hash',
  source = 'fixture',
}: {
  value: string;
  kind?: HashValueKind;
  source?: HashValueSource;
}) {
  const { appChain } = useWallet();
  const [copied, setCopied] = useState('');
  const [full, setFull] = useState(false);
  const { sample, linkable, href, explorerLabel } = resolveHashValueDisplay({
    value,
    kind,
    source,
    chainId: appChain.chainId,
  });
  return (
    <span className="esc-hash">
      <span tabIndex={0} title={value} aria-label={`${sample ? 'sample ' : ''}${kind}, ${value}`}>
        {short(value)}
      </span>
      {sample ? (
        <span className="esc-chip esc-sample-chip" title="Fictional sample value. Not an onchain record.">
          sample
        </span>
      ) : null}
      <button
        aria-label={`Copy ${kind} ${short(value)}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied('Copied');
          } catch {
            setCopied('Copy unavailable. Select the full value below.');
          }
        }}
      >
        Copy
      </button>
      {linkable && href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`View testnet ${kind} ${short(value)} on ${explorerLabel}`}
        >
          ↗
        </a>
      ) : null}
      <span className="esc-sr" role="status">
        {copied}
      </span>
      <span className="esc-hash-full">
        <button aria-label={`Full ${kind}`} aria-expanded={full} onClick={() => setFull(!full)}>
          Full
        </button>
        {full ? <code>{value}</code> : null}
      </span>
    </span>
  );
}