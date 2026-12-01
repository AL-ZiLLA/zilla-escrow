'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { strings } from '@/lib/copy';
import { EscrowShell } from '@/components/escrow/EscrowShell';
import { Icon } from '@/components/escrow/Icon';
import { useDemo } from '@/lib/escrow/DemoProvider';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { partyAddresses, sectionLabel } from '@/lib/escrow/fixture-ui';
import type { Role } from '@/lib/escrow/design-model';

export function PageTitle({
  eyebrow,
  children,
  description,
}: {
  eyebrow: string;
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="esc-page-title">
      <p className="esc-eyebrow">{eyebrow}</p>
      <h1>{children}</h1>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function TxLiveRegion({ message }: { message: string }) {
  return (
    <div className="esc-tx-live" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}

export function ViewerNotice({ roles, connected }: { roles: Role[]; connected: boolean }) {
  if (!connected) return null;
  if (!roles.includes('viewer') || roles.length > 1) return null;
  return <p className="esc-notice">{strings.wallet.viewer}</p>;
}

export function canAct(connected: boolean, roles: Role[]) {
  return connected && !(roles.length === 1 && roles[0] === 'viewer');
}

export function useScreenRole(demoMode: boolean): Role {
  const demo = useDemo();
  const { roles } = useWallet();
  if (demoMode) return demo.role;
  return roles[0] ?? 'viewer';
}

export function ScreenFrame({
  screen,
  demoMode,
  workspace = true,
  className = '',
  children,
}: {
  screen: string;
  demoMode: boolean;
  workspace?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const { address, connect, roles } = useWallet();
  const role = useScreenRole(demoMode);
  const onConnect = () => {
    void connect().catch(() => router.push('/connect'));
  };
  return (
    <EscrowShell
      screen={screen}
      demoMode={demoMode}
      role={role}
      address={address ?? undefined}
      onConnect={onConnect}
      headerRoles={roles}
      workspace={workspace}
      className={className}
      section={sectionLabel(screen)}
    >
      {workspace && screen !== 'landing' ? (
        <div className="esc-breadcrumb">
          <Link href="/">{strings.global.brand}</Link>
          <span>/</span>
          <Link href="/agreement">Agreement 001</Link>
          <span className="esc-breadcrumb-end">
            <Icon name="scope" size={13} /> Signed scope · v2
          </span>
        </div>
      ) : null}
      {children}
    </EscrowShell>
  );
}

export const agreementTabs = [
  ['Overview', '/agreement'],
  ['Milestones', '/milestones'],
  ['Timeline', '/timeline'],
  ['Changes', '/changes'],
  ['Activity', '/activity'],
  ['Scope', '/scope'],
] as const;

export function AgreementTabs({ screen }: { screen: string }) {
  return (
    <nav className="esc-tabs" aria-label="Agreement sections">
      {agreementTabs.map(([label, path]) => (
        <Link key={path} href={path} aria-current={path === `/${screen}` ? 'page' : undefined}>
          {label}
          {label === 'Changes' ? <span>1</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function AgreementHeader() {
  return (
    <div className="esc-agreement-title">
      <PageTitle eyebrow="Agreement 001 · Saltmarsh Coffee Roasters (fictional)">
        Website rebuild and
        <br />
        online ordering.
      </PageTitle>
      <div>
        <p className="esc-meta">v2 · 1 change approved</p>
        <p className="esc-meta">
          Provider
          <br />
          <strong>Fernwood Design Studio (fictional)</strong>
        </p>
      </div>
    </div>
  );
}

export type Parties = ReturnType<typeof partyAddresses>;

export function FundsRules() {
  return (
    <details className="esc-rules" open>
      <summary>How held funds can move</summary>
      <ul>
        <li>{strings.fund.heldRule}</li>
        <li>{strings.fund.claimRule}</li>
        <li>{strings.fund.refundRule}</li>
        <li>{strings.fund.disputeRule}</li>
      </ul>
    </details>
  );
}