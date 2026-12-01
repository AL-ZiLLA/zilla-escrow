'use client';

import { useCallback, useState } from 'react';
import { strings } from '@/lib/copy';
import { fixturePhases } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { approveUsdc, fundMilestone } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { FundingWorkspace } from '@/components/escrow/FundingWorkspace';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { type TxStep } from '@/components/escrow/TxStepper';
import { PageTitle, ScreenFrame, TxLiveRegion, canAct, useScreenRole, ViewerNotice } from './shared';

export function FundScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, usdcBalance, appChain: chain } = useWallet();
  const d = useFixtureDemo();
  const { run, txNote } = useEscrowAction();
  const phases = fixturePhases();
  const m = d.milestones[2];
  const phase = phases[2];
  const owed = 5_000_000;
  const done = d.fundP3;
  const [balance, setBalance] = useState(address ? 'live' : 'sufficient');
  const [steps, setSteps] = useState<TxStep[]>([
    { id: 'approve', label: 'Allow escrow to use 5.00 USDC', tx: { status: 'idle' } },
    { id: 'fund', label: 'Fund P3 into escrow', tx: { status: 'idle' } },
  ]);

  const setStepTx = useCallback((id: string, tx: TxStep['tx']) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, tx } : s)));
  }, []);

  const onStep = useCallback(
    async (index: number) => {
      const agreementId = chain.preparedAgreementId;
      if (agreementId === null) {
        setStepTx(steps[index].id, { status: 'failed', message: strings.hero.missing });
        return;
      }
      try {
        if (index === 0) {
          setStepTx('approve', { status: 'waiting' });
          await run('Approve USDC', async (ctx) => {
            const receipt = await approveUsdc(ctx.wallet, ctx.publicClient, ctx.chain, ctx.account, BigInt(owed));
            setStepTx('approve', {
              status: 'confirmed',
              receipt: {
                hash: receipt.hash,
                chainId: ctx.chain.chainId,
                blockNumber: receipt.blockNumber,
                status: 'success',
              },
            });
            return receipt;
          });
        } else if (index === 1) {
          setStepTx('fund', { status: 'waiting' });
          await run('Fund milestone', async (ctx) => {
            const receipt = await fundMilestone(ctx.wallet, ctx.publicClient, ctx.chain, ctx.account, agreementId, 2n);
            setStepTx('fund', {
              status: 'confirmed',
              receipt: {
                hash: receipt.hash,
                chainId: ctx.chain.chainId,
                blockNumber: receipt.blockNumber,
                status: 'success',
              },
            });
            d.setFundP3(true);
            return receipt;
          });
        }
      } catch {
        /* tx state set in hook */
      }
    },
    [chain.preparedAgreementId, d, owed, run, setStepTx, steps],
  );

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
      {chain.preparedAgreementId === null ? <p className="esc-notice">{strings.hero.missing}</p> : null}
      <MoneySummary totals={d.moneyTotals} />
      <FundingWorkspace
        milestone={m}
        phase={phase}
        owed={owed}
        done={done}
        topup={false}
        role={role}
        balance={usdcBalance && balance === 'live' ? 'live' : balance}
        steps={steps}
        onBalance={setBalance}
        onStep={act && role === 'client' ? (i) => void onStep(i) : () => {}}
        canFund={act && role === 'client' && chain.preparedAgreementId !== null}
      />
      {!act ? <p className="esc-notice">{strings.wallet.disconnected}</p> : null}
    </ScreenFrame>
  );
}