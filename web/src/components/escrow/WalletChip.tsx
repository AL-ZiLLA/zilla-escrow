'use client';

import { strings } from '@/lib/copy';
import { short, type Role } from '@/lib/escrow/design-model';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function WalletChip({
  address,
  role,
  roles,
  onConnect,
}: {
  address?: string;
  role: Role;
  roles?: Role[];
  onConnect?: () => void;
}) {
  const { appChain: chain } = useWallet();
  if (!address) {
    return (
      <button type="button" className="esc-button" onClick={onConnect}>
        {strings.wallet.connect}
      </button>
    );
  }
  const label = roles?.filter((r) => r !== 'viewer').join(', ') || role;
  const title = strings.wallet.connected
    .replace('{roles}', label)
    .replace('{network}', chain.name);
  return (
    <span className="esc-wallet" title={title} tabIndex={0}>
      <span className="green" aria-hidden="true">
        ●
      </span>
      <span className="esc-chip">{short(address)}</span>
      <small>
        {chain.name}
        {label !== 'viewer' ? ` · ${label}` : ''}
      </small>
    </span>
  );
}