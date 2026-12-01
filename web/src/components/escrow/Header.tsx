import Link from 'next/link';
import { defaultChain } from '@/lib/chains/config';
import { strings } from '@/lib/copy';
import { TestnetBadge } from './TestnetBadge';
import { WalletChip } from './WalletChip';
import { NetworkSelector } from './NetworkSelector';
import type { Role } from '@/lib/escrow/model';
import { ThemeToggle } from './ThemeToggle';

const chain = defaultChain();

export function Header({ address, role, onConnect }: { address?: string; role: Role; onConnect?: () => void }) {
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
          <span className="esc-context-dot" /> {strings.global.workspace} <span>/</span> {chain.name}
        </div>
        <div className="esc-header-actions">
          <NetworkSelector />
          <ThemeToggle />
          <WalletChip address={address} role={role} onConnect={onConnect} />
        </div>
      </div>
      <TestnetBadge />
    </header>
  );
}