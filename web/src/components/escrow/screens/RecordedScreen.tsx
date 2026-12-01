'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { strings } from '@/lib/copy';
import { priorDeployments } from '@/lib/escrow/deployment';
import { run, ROLE_LABEL, type RoleKey } from '@/lib/run';
import { REPO_URL } from '@/lib/site';
import { LiveCheck } from '@/components/recorded/LiveCheck';
import { Timeline } from '@/components/recorded/Timeline';
import { AddressLink, Card, Eyebrow, SectionTitle } from '@/components/recorded/ui';
import { Walkthrough } from '@/components/recorded/Walkthrough';
import tests from '@/data/tests.json';
import { ScreenFrame } from './shared';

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
        <Eyebrow>{strings.recorded.current}</Eyebrow>
        <h1 className="esc-page-title">{strings.recorded.title}</h1>
        <p className="esc-meta">{strings.recorded.notAudit}</p>
        <div className="esc-actions">
          <a href="#demo" className="esc-button primary">
            Walk through the demo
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
        <p className="esc-notice">
          {strings.recorded.count.replace('{count}', String(run.steps.length))}. Mock token runs are labeled below.
        </p>
      </section>

      <section id="demo" className="esc-stack">
        <SectionTitle
          eyebrow={strings.recorded.prior}
          title="One project, start to finish"
          lede={
            <>
              {strings.recorded.priorBody}{' '}
              {isLocal
                ? 'This recording comes from a local rehearsal chain.'
                : 'Every transaction below links to Arbiscan on Arbitrum Sepolia.'}
            </>
          }
        />
        <Walkthrough />
      </section>

      <section id="audit">
        <SectionTitle eyebrow="Audit trail" title="Every change, in order" lede="Each row is one transaction and the events the contract emitted." />
        <Card className="p-6 sm:p-8">
          <Timeline />
        </Card>
      </section>

      <section id="contract" className="esc-two-col">
        <Card className="p-6">
          <h3 className="font-display uppercase tracking-wide">Guard rails</h3>
          <dl className="mt-4 divide-y divide-line text-sm">
            {GUARDS.map(([k, v]) => (
              <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr]">
                <dt className="text-bone">{k}</dt>
                <dd className="text-muted">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-6">
          <h3 className="font-display uppercase tracking-wide">Deployment</h3>
          <dl className="mt-4 divide-y divide-line text-sm">
            <Row k="Network" v={`${run.network.name} (chain ${run.network.chainId})`} />
            <Row k="ZillaEscrow" v={<AddressLink address={run.contracts.escrow} />} />
            <Row k="Token (official test USDC)" v={<AddressLink address={run.contracts.token} />} />
            {(['client', 'provider', 'agent', 'arbiter'] as RoleKey[]).map((r) => (
              <Row key={r} k={ROLE_LABEL[r]} v={<AddressLink address={run.roles[r]} />} />
            ))}
            {priorDeployments.map((p) => (
              <Row
                key={p.label}
                k={`${strings.recorded.prior} (${p.label})`}
                v={
                  <span>
                    <AddressLink address={p.escrow} /> <AddressLink address={p.token} />
                    <span className="text-muted">
                      {' '}
                      · {p.note}
                      {p.label === 'v2' ? ` · ${strings.dispute.timeout}` : ''}
                    </span>
                  </span>
                }
              />
            ))}
          </dl>
          <div className="mt-5 border-t border-line pt-5">
            <LiveCheck />
          </div>
        </Card>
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
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}