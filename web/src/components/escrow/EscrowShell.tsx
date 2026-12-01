'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { footerDemo, strings } from '@/lib/copy';
import type { Role } from '@/lib/escrow/design-model';
import { useDemo } from '@/lib/escrow/DemoProvider';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function EscrowShell({
  children,
  screen = 'landing',
  address,
  role,
  onConnect,
  workspace = true,
  showHeader = true,
  className = '',
  demoMode = false,
  section,
  headerRoles,
}: {
  children: ReactNode;
  screen?: string;
  address?: string;
  role?: Role;
  onConnect?: () => void;
  workspace?: boolean;
  showHeader?: boolean;
  className?: string;
  demoMode?: boolean;
  section?: string;
  headerRoles?: Role[];
}) {
  const d = useDemo();
  const activeRole = role ?? d.role ?? 'viewer';
  const previewRole = d.role;

  return (
    <div className={`esc-app esc-screen-${screen} ${className}`.trim()}>
      <a href="#main" className="esc-skip">
        {strings.global.skip}
      </a>
      {showHeader ? (
        <Header
          role={activeRole}
          address={address}
          roles={headerRoles}
          onConnect={onConnect}
          section={workspace ? section : undefined}
        />
      ) : null}
      {demoMode && workspace ? (
        <div className="esc-preview-bar">
          <p>
            <b>
              <span className="esc-preview-dot" /> {strings.demo.title.toUpperCase()}
            </b>
            <span> {strings.global.preview}</span>
          </p>
          <label>
            <span className="esc-demo-controls">{strings.demo.role} ·</span>
            <select
              aria-label={strings.demo.role}
              value={previewRole}
              onChange={(e) => d.setRole(e.target.value as Role)}
            >
              {(['client', 'provider', 'agent', 'arbiter', 'viewer'] as const).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      {workspace ? (
        <div className={`esc-workspace ${screen === 'landing' ? 'esc-workspace-home' : ''}`}>
          <Sidebar screen={screen} demoMode={demoMode} />
          <main id="main" className="esc-main">
            {children}
            <footer className="esc-footer">
              <p>{footerDemo}</p>
              <p>
                <Link href="/recorded">{strings.recorded.live}</Link>
              </p>
            </footer>
          </main>
        </div>
      ) : (
        <main id="main" className="esc-main">
          {children}
        </main>
      )}
    </div>
  );
}