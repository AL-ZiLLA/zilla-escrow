'use client';

import { money } from '@/lib/escrow/model';
import { FIXTURE } from '@/lib/escrow/fixture-ui';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { AgreementHeader, AgreementTabs, ScreenFrame } from './shared';

export function ScopeScreen({ demoMode }: { demoMode: boolean }) {
  const d = useFixtureDemo();
  const { agreement } = FIXTURE;
  return (
    <ScreenFrame screen="scope" demoMode={demoMode}>
      <AgreementHeader />
      <MoneySummary totals={d.moneyTotals} />
      <AgreementTabs screen="scope" />
      <section className="esc-panel">
        <p className="esc-eyebrow">Scope of work · v2</p>
        <h2>{agreement.title}</h2>
        <p>Rebuild the marketing site and add online ordering. Each phase is paid from escrow when its deliverables are approved.</p>
        <dl className="esc-compare">
          <div>
            <dt>Prepared for</dt>
            <dd>{agreement.client.name} (fictional)</dd>
          </div>
          <div>
            <dt>Prepared by</dt>
            <dd>{agreement.provider.name} (fictional)</dd>
          </div>
        </dl>
        {agreement.milestones.map((m) => (
          <section key={m.code} className="esc-scope-phase">
            <h3>
              {m.code} · {m.title}
            </h3>
            <ul>
              {m.deliverables.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="esc-label">Acceptance criteria</p>
            <ul>
              {m.acceptanceCriteria.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="esc-meta">
              {money(BigInt(m.amountBase))} · due {m.due}
            </p>
          </section>
        ))}
      </section>
    </ScreenFrame>
  );
}