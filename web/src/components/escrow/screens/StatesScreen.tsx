'use client';

import Link from 'next/link';
import { useState } from 'react';
import { strings } from '@/lib/copy';
import { money } from '@/lib/escrow/model';
import { DEFAULT_SNAPSHOT_ID, buildLegacyMilestones, moneyTotals, fixturePhases } from '@/lib/escrow/fixture-ui';
import { EmptyState } from '@/components/escrow/EmptyState';
import { ErrorState } from '@/components/escrow/ErrorState';
import { MilestoneCard } from '@/components/escrow/MilestoneCard';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { Skeletons } from '@/components/escrow/Skeletons';
import { StatusChip } from '@/components/escrow/StatusChip';
import { errors } from '@/lib/escrow/errors';
import { PageTitle, ScreenFrame } from './shared';

export function StatesScreen({ demoMode }: { demoMode: boolean }) {
  const [state, setState] = useState('empty');
  const [code, setCode] = useState('UserRejected');
  const milestones = buildLegacyMilestones(DEFAULT_SNAPSHOT_ID);
  const phases = fixturePhases();

  return (
    <ScreenFrame screen="states" demoMode={demoMode}>
      <PageTitle eyebrow="11 · System states" description={strings.demo.noAgreements}>
        Every state.
        <br />
        A clear next step.
      </PageTitle>
      <div className="esc-tabs">
        {['empty', 'connected empty', 'loading', 'error', 'read-only', 'status chips'].map((x) => (
          <button key={x} type="button" aria-pressed={state === x} onClick={() => setState(x)}>
            {x}
          </button>
        ))}
      </div>
      {state === 'empty' ? <EmptyState /> : null}
      {state === 'connected empty' ? <EmptyState connected /> : null}
      {state === 'loading' ? <Skeletons /> : null}
      {state === 'error' ? (
        <>
          <label className="esc-state-picker">
            Error
            <select value={code} onChange={(e) => setCode(e.target.value)}>
              {Object.keys(errors).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <ErrorState
            code={code}
            outcome={code === 'RPC' ? strings.tx.unknown : strings.global.preview}
            onRetry={() => setState('empty')}
          />
        </>
      ) : null}
      {state === 'read-only' ? (
        <>
          <p className="esc-notice">{strings.wallet.viewer}</p>
          <MoneySummary totals={moneyTotals(DEFAULT_SNAPSHOT_ID)} />
          <MilestoneCard milestone={milestones[1]} phase={phases[1]} role="viewer" />
        </>
      ) : null}
      {state === 'status chips' ? (
        <section className="esc-panel">
          <h2>Status grammar</h2>
          <div className="esc-chip-gallery">
            {[
              'Pending',
              'Funded',
              'Submitted',
              'Released',
              'Proposed',
              'Active',
              'Waiting for wallet',
              'Confirmed',
              'Failed',
            ].map((s) => (
              <StatusChip key={s} status={s} />
            ))}
          </div>
        </section>
      ) : null}
      <p className="esc-meta">
        <Link href="/agreement">{strings.hero.open}</Link>
      </p>
    </ScreenFrame>
  );
}