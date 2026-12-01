'use client';

import { useState } from 'react';
import { strings } from '@/lib/copy';
import { designTotals, type TxStep, type TxStatus } from '@/lib/escrow/model';
import { fixturePhases } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { FundingWorkspace } from '@/components/escrow/FundingWorkspace';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import {
  PageTitle,
  ScreenFrame,
  TxLiveRegion,
  canAct,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function FundScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const phases = fixturePhases();
  const m = d.milestones[2];
  const phase = phases[2];
  const owed = 5_000_000;
  const done = d.fundP3;
  const [balance, setBalance] = useState('sufficient');
  const [txNote, setTxNote] = useState('');
  const [steps, setSteps] = useState<TxStep[]>([
    { id: 'approve', label: `Allow escrow to use 5.00 USDC`, status: 'Ready' },
    { id: 'fund', label: 'Fund P3 into escrow', status: 'Ready' },
  ]);

  function advance(index: number) {
    const next: Record<TxStatus, TxStatus> = {
      Ready: 'Waiting for wallet',
      'Waiting for wallet': 'Pending',
      Pending: 'Confirmed',
      Confirmed: 'Confirmed',
      Failed: 'Waiting for wallet',
    };
    const status = next[steps[index].status];
    setSteps(steps.map((s, i) => (i === index ? { ...s, status } : s)));
    if (index === 1 && status === 'Confirmed') {
      d.setFundP3(true);
      setTxNote(strings.tx.confirmed);
    } else if (status === 'Waiting for wallet') {
      setTxNote(strings.tx.waiting);
    } else if (status === 'Pending') {
      setTxNote(strings.tx.pending);
    }
  }

  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);

  return (
    <ScreenFrame screen="fund" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <div className="esc-funding-titlebar">
        <PageTitle eyebrow="Payments / Fund a milestone" description={strings.fund.heldRule}>
          Fund the next milestone.
        </PageTitle>
      </div>
      <TxLiveRegion message={txNote} />
      <MoneySummary totals={d.moneyTotals} />
      <FundingWorkspace
        milestone={m}
        phase={phase}
        owed={owed}
        done={done}
        topup={false}
        role={role}
        balance={balance}
        steps={steps}
        onBalance={setBalance}
        onStep={act && role === 'client' ? advance : () => {}}
      />
      {!act ? <p className="esc-notice">{strings.wallet.disconnected}</p> : null}
    </ScreenFrame>
  );
}