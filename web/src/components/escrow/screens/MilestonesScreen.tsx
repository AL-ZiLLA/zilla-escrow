'use client';

import { fixturePhases } from '@/lib/escrow/fixture-ui';
import { MilestoneCard } from '@/components/escrow/MilestoneCard';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { AgreementHeader, AgreementTabs, ScreenFrame, useScreenRole, ViewerNotice } from './shared';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function MilestonesScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const phases = fixturePhases();
  return (
    <ScreenFrame screen="milestones" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <AgreementHeader />
      <MoneySummary totals={d.moneyTotals} />
      <AgreementTabs screen="milestones" />
      <div className="esc-stack">{d.milestones.map((m, i) => <MilestoneCard key={m.index} milestone={m} phase={phases[i]} role={role} />)}</div>
    </ScreenFrame>
  );
}