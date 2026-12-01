'use client';

import { useCallback, useEffect, useState } from 'react';
import { strings } from '@/lib/copy';
import { fixturePhases } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { fundMilestoneIndexForAgreement } from '@/lib/escrow/fund-milestone-index';
import { approveUsdc, fundMilestone, readAgreementMilestones } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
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
  const m = d.milestones[2];
  const phase = phases[2];
  const owed = 5_000_000;
  const done = d.fundP3;
  const [balance, setBalance] = useState('live');
  const [steps, setSteps] = useState<TxStep[]>([
    { id: 'approve', label: 'Allow escrow to use 5.00 USDC', tx: { status: 'idle' } },
    { id: 'fund', label: 'Fund P3 into escrow', tx: { status: 'idle' } },
  ]);
  const [fundMilestoneIndex, setFundMilestoneIndex] = useState<bigint | null>(null);
  const [milestoneLoadError, setMilestoneLoadError] = useState('');

  const preparedId = chain.preparedAgreementId;
  const escrowAddress = chain.escrow.address;

  useEffect(() => {
    let cancelled = false;
    if (!publicClient || preparedId === null || !escrowAddress) {
      setFundMilestoneIndex(null);
      setMilestoneLoadError('');
      return;
    }
    setMilestoneLoadError('');
    void readAgreementMilestones(publicClient, escrowAddress, preparedId)
      .then((list) => {
        if (cancelled) return;
        const index = fundMilestoneIndexForAgreement(list);
        setFundMilestoneIndex(index ?? 0n);
      })
      .catch(() => {
        if (!cancelled) {
          setFundMilestoneIndex(null);
          setMilestoneLoadError('Could not read milestones from chain. Refresh and try again.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [publicClient, preparedId, escrowAddress]);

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
          if (fundMilestoneIndex === null) {
            setStepTx('fund', { status: 'failed', message: 'Milestone index not ready. Retry in a moment.' });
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
              fundMilestoneIndex,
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
    [chain.preparedAgreementId, d, fundMilestoneIndex, owed, run, setStepTx, steps],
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
      {milestoneLoadError ? <p className="esc-notice">{milestoneLoadError}</p> : null}
      <MoneySummary totals={d.moneyTotals} />
      <FundingWorkspace
        milestone={m}
        phase={phase}
        owed={owed}
        done={done}
        topup={false}
        role={role}
        balance={address ? (demoMode ? balance : 'live') : 'offline'}
        steps={steps}
        onBalance={setBalance}
        demoMode={demoMode}
        onStep={act && role === 'client' ? (i) => void onStep(i) : () => {}}
        canFund={act && role === 'client' && chain.preparedAgreementId !== null}
      />
      {!act ? <p className="esc-notice">{strings.wallet.disconnected}</p> : null}
    </ScreenFrame>
  );
}