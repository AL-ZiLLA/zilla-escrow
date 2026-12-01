'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { strings } from '@/lib/copy';
import { priorDeployments } from '@/lib/escrow/deployment';
import { run, ROLE_LABEL, type RoleKey } from '@/lib/run';
import { REPO_URL } from '@/lib/site';
import { LiveCheck } from '@/components/recorded/LiveCheck';
import { Timeline } from '@/components/recorded/Timeline';
import { Walkthrough } from '@/components/recorded/Walkthrough';
import { PageTitle, ScreenFrame } from './shared';
import { HashValue } from '@/components/escrow/HashValue';

const isLocal = run.network.chainId === 31337;

const GUARDS: [string, string][] = [
  ['No admin', 'No owner, no pause, no upgrade. Funds move only by the rules below.'],
  [
    'Silent arbiter timeout (v3 prior version)',
    'v3 used an even split if any proof hash existed at timeout (including junk posted during the dispute). Superseded by v4; see current dispute copy when v4 is deployed.',
  ],
  ['Missed deadline', 'The client can take back a funded phase 7 days after its due date if no proof was posted.'],
];

export function RecordedScreen({ demoMode }: { demoMode: boolean }) {
  return (
    <ScreenFrame screen="recorded" demoMode={demoMode} workspace={false} className="esc-recorded">
      <section className="esc-panel esc-recorded-hero">
        <p className="esc-eyebrow">{strings.recorded.current}</p>
        <PageTitle eyebrow="" description={strings.recorded.notAudit}>
          {strings.recorded.title}
        </PageTitle>
        <p className="esc-notice">{strings.recorded.currentMissing}</p>
        <div className="esc-actions">
          <a href="#prior-run" className="esc-button primary">
            {strings.recorded.mockRunEyebrow}
          </a>
          <a href="#audit" className="esc-button">
            {strings.recorded.live}
          </a>
          {REPO_URL ? (
            <a href={REPO_URL} className="esc-button" target="_blank" rel="noreferrer">
              Source ↗
            </a>
          ) : null}
        </div>
      </section>

      <section id="prior-run" className="esc-stack esc-recorded-prior">
        <div className="esc-page-title">
          <p className="esc-eyebrow">{strings.recorded.mockRunEyebrow}</p>
          <h2>One project, start to finish</h2>
          <p>
            {strings.recorded.priorBody}{' '}
            {isLocal
              ? 'This recording comes from a local rehearsal chain.'
              : 'Every transaction below links to Arbiscan on Arbitrum Sepolia.'}
          </p>
          <p className="esc-meta">
            {strings.recorded.count.replace('{count}', String(run.steps.length))}. {strings.global.preview}
          </p>
        </div>
        <div className="esc-panel esc-recorded-walkthrough">
          <Walkthrough />
        </div>
      </section>

      <section id="audit" className="esc-stack">
        <div className="esc-page-title">
          <p className="esc-eyebrow">Audit trail</p>
          <h2>Every change, in order</h2>
          <p className="esc-meta">Each row is one transaction and the events the contract emitted.</p>
        </div>
        <div className="esc-panel esc-recorded-timeline">
          <Timeline />
        </div>
      </section>

      <section id="contract" className="esc-two-col">
        <section className="esc-panel">
          <h3 className="esc-eyebrow">Guard rails</h3>
          <dl className="esc-recorded-dl">
            {GUARDS.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="esc-panel">
          <h3 className="esc-eyebrow">Deployment (mock token run)</h3>
          <dl className="esc-recorded-dl">
            <Row k="Network" v={`${run.network.name} (chain ${run.network.chainId})`} />
            <Row k="ZillaEscrow" v={<HashValue value={run.contracts.escrow} kind="address" />} />
            <Row k={strings.recorded.mockToken} v={<HashValue value={run.contracts.token} kind="address" />} />
            {(['client', 'provider', 'agent', 'arbiter'] as RoleKey[]).map((r) => (
              <Row key={r} k={ROLE_LABEL[r]} v={<HashValue value={run.roles[r]} kind="address" />} />
            ))}
            {priorDeployments.map((p) => (
              <Row
                key={p.label}
                k={`${strings.recorded.prior} (${p.label})`}
                v={
                  <span className="esc-recorded-prior-row">
                    <HashValue value={p.escrow} kind="address" /> <HashValue value={p.token} kind="address" />
                    <span className="esc-meta">
                      {' '}
                      · {p.note}
                      {p.label === 'v2' ? ` · ${strings.dispute.timeout}` : ''}
                    </span>
                  </span>
                }
              />
            ))}
          </dl>
          <div className="esc-recorded-live">
            <LiveCheck />
          </div>
        </section>
      </section>

      <footer className="esc-footer esc-recorded-footer">
        <p>{strings.global.footer}</p>
        <p>
          <Link href="/">{strings.global.brand}</Link>
        </p>
      </footer>
    </ScreenFrame>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="esc-recorded-row">
      <dt className="esc-meta">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}