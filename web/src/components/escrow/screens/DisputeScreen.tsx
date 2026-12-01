'use client';

import { useState } from 'react';
import { strings } from '@/lib/copy';
import { money } from '@/lib/escrow/model';
import { partyAddresses } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { DisputePanel } from '@/components/escrow/DisputePanel';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { StatusChip } from '@/components/escrow/StatusChip';
import {
  FundsRules,
  PageTitle,
  ScreenFrame,
  TxLiveRegion,
  canAct,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { openDispute, resolveDispute, refundExpired, claimAfterReview } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function DisputeScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const parties = partyAddresses();
  const [opened, setOpened] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [amount, setAmount] = useState(6_000_000n);
  const { run, txNote } = useEscrowAction();
  const held = 10_000_000n;
  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);
  const disputeIndex = 3n;

  return (
    <ScreenFrame screen="dispute" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <PageTitle eyebrow="09 · Disputes and refunds" description={strings.dispute.postDuring}>
        A pause.
        <br />
        A path forward.
      </PageTitle>
      <TxLiveRegion message={txNote} />
      <MoneySummary totals={d.moneyTotals} />
      <div className="esc-two-col">
        <div className="esc-stack">
          <DisputePanel
            held={held}
            arbiter={parties.arbiter}
            role={role}
            providerAmount={amount}
            opened={opened}
            resolved={resolved}
            onAmount={(v) => {
              try {
                setAmount(BigInt(Math.round(Number(v) * 1e6)));
              } catch {
                setAmount(0n);
              }
            }}
            onOpen={() => {
              if (!act) return;
              void run(strings.dispute.open, async (ctx) => {
                const agreementId = ctx.chain.preparedAgreementId;
                if (agreementId === null) throw new Error(strings.hero.missing);
                const receipt = await openDispute(
                  ctx.wallet,
                  ctx.publicClient,
                  ctx.chain,
                  ctx.account,
                  agreementId,
                  disputeIndex,
                );
                setOpened(true);
                return receipt;
              }).catch(() => {});
            }}
            onResolve={() => {
              if (!act) return;
              void run(strings.dispute.resolve, async (ctx) => {
                const agreementId = ctx.chain.preparedAgreementId;
                if (agreementId === null) throw new Error(strings.hero.missing);
                const receipt = await resolveDispute(
                  ctx.wallet,
                  ctx.publicClient,
                  ctx.chain,
                  ctx.account,
                  agreementId,
                  disputeIndex,
                  amount,
                );
                setResolved(true);
                return receipt;
              }).catch(() => {});
            }}
          />
          {resolved ? (
            <section className="esc-panel">
              <StatusChip status="Resolved" />
              <p>
                Provider: {money(amount)} · Client: {money(held - amount)}
              </p>
            </section>
          ) : null}
        </div>
        <section className="esc-panel">
          <p className="esc-eyebrow">Other exits</p>
          <h2>When a refund or claim unlocks.</h2>
          <article className="esc-refund">
            <h3>Client · Take back held funds</h3>
            <p>{strings.dispute.refundHelp}</p>
            {act ? (
              <button
                type="button"
                className="esc-button"
                disabled={opened}
                onClick={() => {
                  void run(strings.dispute.refund, async (ctx) => {
                    const agreementId = ctx.chain.preparedAgreementId;
                    if (agreementId === null) throw new Error(strings.hero.missing);
                    return refundExpired(
                      ctx.wallet,
                      ctx.publicClient,
                      ctx.chain,
                      ctx.account,
                      agreementId,
                      disputeIndex,
                    );
                  }).catch(() => {});
                }}
              >
                {strings.dispute.refund}
              </button>
            ) : (
              <p className="esc-meta">{strings.wallet.disconnected}</p>
            )}
          </article>
          <article className="esc-refund">
            <h3>Provider · Claim payment</h3>
            <p>{strings.dispute.claimHelp}</p>
            {act ? (
              <button
                type="button"
                className="esc-button"
                disabled={d.releaseP2}
                onClick={() => {
                  void run(strings.dispute.claim, async (ctx) => {
                    const agreementId = ctx.chain.preparedAgreementId;
                    if (agreementId === null) throw new Error(strings.hero.missing);
                    return claimAfterReview(ctx.wallet, ctx.publicClient, ctx.chain, ctx.account, agreementId, 1n);
                  }).catch(() => {});
                }}
              >
                {strings.dispute.claim}
              </button>
            ) : (
              <p className="esc-meta">{strings.wallet.disconnected}</p>
            )}
          </article>
          <FundsRules />
          <p className="esc-meta">{strings.dispute.timeout}</p>
        </section>
      </div>
    </ScreenFrame>
  );
}