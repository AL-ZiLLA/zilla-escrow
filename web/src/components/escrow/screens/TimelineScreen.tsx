'use client';

import { MoneySummary } from '@/components/escrow/MoneySummary';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { AgreementHeader, AgreementTabs, ScreenFrame } from './shared';
import { FixtureTimeline } from './FixtureTimeline';

export function TimelineScreen({ demoMode }: { demoMode: boolean }) {
  const d = useFixtureDemo();
  return (
    <ScreenFrame screen="timeline" demoMode={demoMode}>
      <AgreementHeader />
      <MoneySummary totals={d.moneyTotals} />
      <AgreementTabs screen="timeline" />
      <FixtureTimeline />
    </ScreenFrame>
  );
}