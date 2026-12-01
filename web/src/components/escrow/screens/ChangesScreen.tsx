'use client';

import { useState } from 'react';
import { keccak256, stringToBytes } from 'viem';
import { strings } from '@/lib/copy';
import { units, type Impact } from '@/lib/escrow/model';
import { errors } from '@/lib/escrow/errors';
import { FIXTURE } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { ChangeOrderForm, type ChangeDraft } from '@/components/escrow/ChangeOrderForm';
import { ImpactPanel } from '@/components/escrow/ImpactPanel';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { StatusChip } from '@/components/escrow/StatusChip';
import { HashValue } from '@/components/escrow/HashValue';
import { ErrorState } from '@/components/escrow/ErrorState';
import {
  PageTitle,
  ScreenFrame,
  canAct,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { approveChangeOrder, declineChangeOrder, proposeChangeOrder } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { TxLiveRegion } from './shared';

export function ChangesScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, roles } = useWallet();
  const d = useFixtureDemo();
  const co = FIXTURE.changeOrder;
  const [draft, setDraft] = useState<ChangeDraft>({
    target: '1',
    cost: '2.00',
    due: '2026-12-19',
    reason: co.reason,
    scope: 'Add responsive ordering-page layouts.',
  });
  const [mode, setMode] = useState('approval');
  const [status, setStatus] = useState('Proposed');
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const { run, txNote } = useEscrowAction();
  const act = canAct(Boolean(address), roles);

  const view: Impact = {
    totalBefore: 18_000_000n,
    totalAfter: 20_000_000n,
    milestoneBefore: 8_000_000n,
    milestoneAfter: 10_000_000n,
    dueBefore: '2026-12-15T18:00:00Z',
    dueAfter: co.newDue ?? '2026-12-19T18:00:00Z',
    endBefore: '2026-12-17T18:00:00Z',
    endAfter: co.newProjectEnd ?? '2026-12-19T18:00:00Z',
    days: 4,
    endDays: 2,
    versionBefore: 1,
    versionAfter: 2,
  };

  function submit() {
    try {
      const value = units(draft.cost);
      if (value <= 0n) throw new Error(errors.NoOp);
      if (!draft.due || draft.due < '2026-12-15') throw new Error(errors.InvalidDate);
      setError('');
      if (!act) return;
      void run(strings.changes.propose, async (ctx) => {
        const agreementId = ctx.chain.preparedAgreementId;
        if (agreementId === null) throw new Error(strings.hero.missing);
        const input = {
          target: Number(draft.target),
          costDelta: value,
          newDueDate: BigInt(Math.floor(Date.parse(draft.due) / 1000)),
          phaseRef: keccak256(stringToBytes(`CO-${draft.target}`)),
          newScopeHash: '0x0000000000000000000000000000000000000000000000000000000000000000' as const,
          reasonURI: draft.reason,
        };
        return proposeChangeOrder(ctx.wallet, ctx.publicClient, ctx.chain, ctx.account, agreementId, input);
      }).catch((e) => setError((e as Error).message));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <ScreenFrame screen="changes" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={roles} />
      <PageTitle eyebrow="08 · Changes" description={strings.changes.baseline}>
        See the impact.
        <br />
        Then decide.
      </PageTitle>
      <TxLiveRegion message={txNote} />
      <MoneySummary totals={d.moneyTotals} />
      <div className="esc-tabs" aria-label="Change view">
        <button type="button" aria-pressed={mode === 'approval'} onClick={() => setMode('approval')}>
          Review CO-2
        </button>
        <button type="button" aria-pressed={mode === 'request'} onClick={() => setMode('request')}>
          {strings.changes.propose}
        </button>
      </div>
      <div className="esc-two-col">
        <div className="esc-stack">
          {mode === 'request' ? (
            act && ['client', 'provider'].includes(role) ? (
              <ChangeOrderForm value={draft} milestones={d.milestones} error={error} onChange={setDraft} onSubmit={submit} />
            ) : (
              <p className="esc-notice">{strings.changes.notProposer}</p>
            )
          ) : (
            <section className="esc-panel">
              <StatusChip status={status} />
              <p className="esc-eyebrow">CO-2 · Proposed by provider · Based on v1</p>
              <h2>{co.reason}</h2>
              <p>{strings.global.preview}</p>
              <HashValue value="0x0000000000000000000000000000000000000000000000000000000000000000" />
              {status === 'Stale' ? <ErrorState code="StaleChangeOrder" /> : null}
              {status === 'Proposed' && act && role === 'client' ? (
                <>
                  <label className="esc-check">
                    <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
                    {strings.changes.check}
                  </label>
                  <MotionButtons
                    checked={checked}
                    onApprove={() => {
                      void run(strings.changes.approve, async (ctx) => {
                        const agreementId = ctx.chain.preparedAgreementId;
                        if (agreementId === null) throw new Error(strings.hero.missing);
                        const receipt = await approveChangeOrder(
                          ctx.wallet,
                          ctx.publicClient,
                          ctx.chain,
                          ctx.account,
                          agreementId,
                          1n,
                        );
                        setStatus('Approved');
                        return receipt;
                      }).catch(() => {});
                    }}
                    onDecline={() => {
                      void run(strings.changes.decline, async (ctx) => {
                        const agreementId = ctx.chain.preparedAgreementId;
                        if (agreementId === null) throw new Error(strings.hero.missing);
                        const receipt = await declineChangeOrder(
                          ctx.wallet,
                          ctx.publicClient,
                          ctx.chain,
                          ctx.account,
                          agreementId,
                          1n,
                        );
                        setStatus('Declined');
                        return receipt;
                      }).catch(() => {});
                    }}
                  />
                </>
              ) : null}
              {status === 'Approved' ? <p className="esc-notice">{strings.changes.after.replace('{amount}', '2.00')}</p> : null}
            </section>
          )}
        </div>
        <ImpactPanel value={view} />
      </div>
    </ScreenFrame>
  );
}

function MotionButtons({
  checked,
  onApprove,
  onDecline,
}: {
  checked: boolean;
  onApprove: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="esc-actions">
      <button type="button" className="esc-button primary" disabled={!checked} onClick={onApprove}>
        {strings.changes.approve}
      </button>
      <button type="button" className="esc-button" onClick={onDecline}>
        {strings.changes.decline}
      </button>
    </div>
  );
}