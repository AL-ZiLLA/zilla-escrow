'use client';

import Link from 'next/link';
import { useState } from 'react';
import { strings } from '@/lib/copy';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { PageTitle, ScreenFrame } from './shared';

export function ActivityScreen({ demoMode }: { demoMode: boolean }) {
  const d = useFixtureDemo();
  const [filter, setFilter] = useState('All');

  return (
    <ScreenFrame screen="activity" demoMode={demoMode}>
      <PageTitle eyebrow="10 · Audit timeline" description={strings.activity.intro}>
        Every step.
        <br />
        A shared record.
      </PageTitle>
      <MoneySummary totals={d.moneyTotals} />
      <p className="esc-notice">{strings.activity.partial}</p>
      <div className="esc-section-head">
        <div className="esc-tabs" aria-label="Filter events">
          {strings.activity.filters.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <section className="esc-panel">
        <h2>{strings.activity.empty}</h2>
        <p>{strings.global.preview}</p>
        <Link href="/recorded" className="esc-text-link">
          {strings.recorded.live} →
        </Link>
      </section>
    </ScreenFrame>
  );
}