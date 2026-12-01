import Link from 'next/link';
import { strings } from '@/lib/copy';
import { withChain } from '@/lib/chains/networkUi';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { TestnetBadge } from './TestnetBadge';
import { WalletChip } from './WalletChip';
import { NetworkSelector } from './NetworkSelector';
import type { Role } from '@/lib/escrow/model';
import { ThemeToggle } from './ThemeToggle';

export function Header({
  address,
  role,
  roles,
  onConnect,
  section,
}: {
  address?: string;
  role: Role;
  roles?: Role[];
  onConnect?: () => void;
  section?: string;
}) {
  const { appChain } = useWallet();
  return (
    <header className="esc-header">
      <div className="esc-header-row">
        <Link className="esc-brand" href="/">
          {/* eslint-disable-next-line @next/next/no-img-element -- official unmodified SVG */}
          <img src="/zilla-logo-official.svg" width="36" height="36" alt="" className="esc-brand-logo" />
          <span>
            Zilla <b>Escrow</b>
            <small>{strings.global.by}</small>
          </span>
        </Link>
        <div className="esc-header-context">
          <span className="esc-context-dot" /> {strings.global.workspace}{' '}
          <span className="esc-header-sep" aria-hidden="true">
            /
          </span>{' '}
          <span className="esc-header-section">{section ?? appChain.name}</span>
        </div>
        <div className="esc-header-actions">
          <NetworkSelector />
          <ThemeToggle />
          <WalletChip address={address} role={role} roles={roles} onConnect={onConnect} />
        </div>
      </div>
      <TestnetBadge label={withChain(strings.global.badge, appChain)} />
    </header>
  );
}