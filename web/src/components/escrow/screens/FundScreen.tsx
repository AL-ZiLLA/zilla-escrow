'use client';

import { useCallback, useMemo, useState } from 'react';
import { strings } from '@/lib/copy';
import { fixturePhases } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { approveUsdc, fundMilestone } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useFundMilestoneIndex } from '@/lib/escrow/useFundMilestoneIndex';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { FundingWorkspace } from '@/components/escrow/FundingWorkspace';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { type TxStep } from '@/components/escrow/TxStepper';
import { PageTitle, ScreenFrame, TxLiveRegion, canAct, useScreenRole, ViewerNotice } from './shared';

export function FundScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, appChain: chain, publicClient } = useWallet();
  const d = useFixtureDemo();
  const { run, txNote } = useEscrowAction();
  const phases = fixturePhases();
  const owed = 5_000_000;
  const done = d.fundP3;
  const [balance, setBalance] = useState('live');

  const fundTarget = useFundMilestoneIndex(
    publicClient ?? undefined,
    chain.escrow.address ?? undefined,
    chain.preparedAgreementId,
  );

  const milestoneUiIndex =
    fundTarget.index !== null ? Number(fundTarget.index) : fundTarget.noFundable ? 0 : 2;
  const m = d.milestones[Math.min(milestoneUiIndex, d.milestones.length - 1)] ?? d.milestones[0];
  const phase = phases[Math.min(milestoneUiIndex, phases.length - 1)] ?? phases[0];

  const fundStepLabel = useMemo(() => {
    if (fundTarget.noFundable) return 'No fundable milestone on chain';
    if (fundTarget.index === null) return 'Fund milestone into escrow';
    const shortLabel = m.label.replace(/^P\d\s+/, '');
    return `Fund ${shortLabel} into escrow`;
  }, [fundTarget.index, fundTarget.noFundable, m.label]);

  const [steps, setSteps] = useState<TxStep[]>([
    { id: 'approve', label: 'Allow escrow to use 5.00 USDC', tx: { status: 'idle' } },
    { id: 'fund', label: fundStepLabel, tx: { status: 'idle' } },
  ]);

  const stepsForUi = useMemo(
    () => steps.map((s) => (s.id === 'fund' ? { ...s, label: fundStepLabel } : s)),
    [steps, fundStepLabel],
  );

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
      if (fundTarget.noFundable) {
        setStepTx(steps[index].id, {
          status: 'failed',
          message: 'Every milestone is already fully funded or completed on chain.',
        });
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
          if (fundTarget.index === null) {
            setStepTx('fund', {
              status: 'failed',
              message: fundTarget.loading
                ? 'Loading milestone index from chain…'
                : 'Milestone index not ready. Refresh and try again.',
            });
            return;
          }
          setStepTx('fund', { status: 'waiting' });
          await run('Fund milestone', async (ctx) => {
            const receipt = await fundMilestone(
              ctx.wallet,
              ctx.publicClient,
              ctx.chain,
              ctx.account,
              agreementId,
              fundTarget.index!,
            );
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
    [chain.preparedAgreementId, d, fundTarget.index, fundTarget.loading, fundTarget.noFundable, owed, run, setStepTx, steps],
  );

  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);
  const canFundOnChain =
    act &&
    role === 'client' &&
    chain.preparedAgreementId !== null &&
    !fundTarget.noFundable &&
    !fundTarget.loading &&
    fundTarget.index !== null;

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
      {fundTarget.error ? <p className="esc-notice">{fundTarget.error}</p> : null}
      {fundTarget.noFundable && chain.preparedAgreementId !== null ? (
        <p className="esc-notice">
          No milestone can be funded on this agreement right now (already funded, submitted, or completed).
        </p>
      ) : null}
      <MoneySummary totals={d.moneyTotals} />
      <FundingWorkspace
        milestone={m}
        phase={phase}
        owed={owed}
        done={done}
        topup={false}
        role={role}
        balance={address ? (demoMode ? balance : 'live') : 'offline'}
        steps={stepsForUi}
        onBalance={setBalance}
        demoMode={demoMode}
        onStep={canFundOnChain ? (i) => void onStep(i) : () => {}}
        canFund={canFundOnChain}
      />
      {!act ? <p className="esc-notice">{strings.wallet.disconnected}</p> : null}
    </ScreenFrame>
  );
}