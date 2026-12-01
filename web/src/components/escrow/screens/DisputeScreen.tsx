'use client';

import { useState } from 'react';
import { strings } from '@/lib/copy';
import { money, REVIEW_NOW } from '@/lib/escrow/model';
import { partyAddresses } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { DisputePanel } from '@/components/escrow/DisputePanel';
import { MoneySummary } from '@/components/escrow/MoneySummary';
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
import { useWallet } from '@/lib/escrow/WalletProvider';

export function DisputeScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const parties = partyAddresses();
  const [opened, setOpened] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [amount, setAmount] = useState(6_000_000n);
  const [txNote, setTxNote] = useState('');
  const held = 10_000_000n;
  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);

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
              if (act) {
                setOpened(true);
                setTxNote(strings.dispute.open);
              }
            }}
            onResolve={() => {
              if (act) {
                setResolved(true);
                setTxNote(strings.dispute.resolved.replace('{toProvider}', '6.00').replace('{toClient}', '4.00'));
              }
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
            <button type="button" className="esc-button" disabled={!act || opened}>
              {strings.dispute.refund}
            </button>
          </article>
          <article className="esc-refund">
            <h3>Provider · Claim payment</h3>
            <p>{strings.dispute.claimHelp}</p>
            <button type="button" className="esc-button" disabled={!act || d.releaseP2}>
              {strings.dispute.claim}
            </button>
          </article>
          <FundsRules />
          <p className="esc-meta">{strings.dispute.timeout}</p>
        </section>
      </div>
    </ScreenFrame>
  );
}