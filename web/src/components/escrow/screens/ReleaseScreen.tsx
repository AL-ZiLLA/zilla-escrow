'use client';

import Link from 'next/link';
import { useState } from 'react';
import { strings } from '@/lib/copy';
import { canRelease, money } from '@/lib/escrow/model';
import { fixturePhases, partyAddresses } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { ReleaseDialog } from '@/components/escrow/ReleaseDialog';
import { StatusChip } from '@/components/escrow/StatusChip';
import { HashValue } from '@/components/escrow/HashValue';
import {
  FundsRules,
  PageTitle,
  ScreenFrame,
  TxLiveRegion,
  canAct,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { releaseMilestone } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function ReleaseScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const phases = fixturePhases();
  const parties = partyAddresses();
  const m = d.milestones[1];
  const [open, setOpen] = useState(false);
  const { run, txNote, live } = useEscrowAction();
  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);

  return (
    <ScreenFrame screen="release" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <PageTitle eyebrow="07 · Client approval gate" description={strings.release.final}>
        Accept the work.
        <br />
        Release the payment.
      </PageTitle>
      <TxLiveRegion message={txNote} />
      <MoneySummary totals={d.moneyTotals} />
      <section className="esc-panel esc-release">
        <StatusChip status={d.releaseP2 ? 'Released' : 'Submitted'} detail={d.releaseP2 ? strings.global.preview : strings.release.review} />
        <h2>P2 Site design</h2>
        <p className="esc-big-money">{money(m.amount)}</p>
        <p>
          {strings.release.to}: {parties.roles.provider}
        </p>
        {parties.provider ? (
          <HashValue value={parties.provider} kind="address" />
        ) : (
          <p className="esc-meta">Provider wallet will appear after this agreement is accepted on chain.</p>
        )}
        <ul>
          {phases[1].deliverables.map((x) => (
            <li key={x.id}>{x.label}</li>
          ))}
        </ul>
        <p className="esc-notice">{strings.release.final}</p>
        {m.proof ? (
          <HashValue value={m.proof.proof_hash} />
        ) : (
          <p className="esc-meta">Proof hash will appear after delivery evidence is posted on chain.</p>
        )}
        {act && !d.releaseP2 && parties.provider && m.proof ? (
          <button
            type="button"
            className="esc-button primary esc-mobile-primary"
            disabled={!canRelease(m, role)}
            onClick={() => setOpen(true)}
          >
            {strings.release.review}
          </button>
        ) : null}
        {d.releaseP2 ? <p className="esc-notice">{strings.global.preview}</p> : null}
        <Link className="esc-text-link" href="/proof">
          Back to proof →
        </Link>
        <FundsRules />
      </section>
      {m.proof && parties.provider ? (
        <ReleaseDialog
          open={open}
          amount={BigInt(m.amount)}
          providerAddress={parties.provider}
          providerName={parties.roles.provider}
          proofHash={m.proof.proof_hash as `0x${string}`}
          tx={live}
          onClose={() => setOpen(false)}
          onRelease={() => {
            void run(strings.release.review, async (ctx) => {
              const agreementId = ctx.chain.preparedAgreementId;
              if (agreementId === null) throw new Error(strings.hero.missing);
              const receipt = await releaseMilestone(
                ctx.wallet,
                ctx.publicClient,
                ctx.chain,
                ctx.account,
                agreementId,
                1n,
              );
              d.setReleaseP2(true);
              setOpen(false);
              return receipt;
            }).catch(() => {});
          }}
        />
      ) : null}
    </ScreenFrame>
  );
}