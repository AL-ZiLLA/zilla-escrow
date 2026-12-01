'use client';

import Link from 'next/link';
import { strings } from '@/lib/copy';
import { canRelease, money } from '@/lib/escrow/model';
import { fixturePhases, partyAddresses } from '@/lib/escrow/fixture-ui';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { FundsRail } from '@/components/escrow/FundsRail';
import { MilestoneCard } from '@/components/escrow/MilestoneCard';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { NextActionCard } from '@/components/escrow/NextActionCard';
import { StatusChip } from '@/components/escrow/StatusChip';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import {
  AgreementHeader,
  AgreementTabs,
  canAct,
  ScreenFrame,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { FixtureTimeline } from './FixtureTimeline';
import { AgentTrustChips } from '@/components/escrow/AgentTrustChips';
import { useAgentIdentityId } from '@/lib/escrow/useAgentIdentityId';
import { useFixtureAgentAddress } from '@/lib/escrow/useFixtureAgentAddress';

export function AgreementScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, roles } = useWallet();
  const d = useFixtureDemo();
  const phases = fixturePhases();
  const parties = partyAddresses();
  const agentAddress = useFixtureAgentAddress();
  const agentIdentityId = useAgentIdentityId();

  const cardList = d.milestones.map((m, i) => (
    <MilestoneCard key={m.index} milestone={m} phase={phases[i]} role={role} />
  ));

  const p2 = d.milestones[1];
  const showRelease =
    canAct(Boolean(address), roles) &&
    canRelease(p2, role) &&
    !d.releaseP2;

  return (
    <ScreenFrame screen="agreement" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={roles} />
      <AgreementHeader />
      <AgentTrustChips agentAddress={agentAddress} agentIdentityId={agentIdentityId} />
      <MoneySummary totals={d.moneyTotals} />
      <AgreementTabs screen="agreement" />
      {showRelease ? (
        <NextActionCard
          title="Site design is ready for your review."
          description={`Inspect the agent's proof, then release ${money(p2.amount)} when you accept the work.`}
          href="/proof"
          label="Review delivery"
        />
      ) : (
        <NextActionCard
          eyebrow="Agreement overview"
          title={d.releaseP2 ? 'Site design payment released.' : 'Keep the next step clear.'}
          description={
            role === 'provider'
              ? 'Review your open milestones, proof submissions and upcoming claim windows.'
              : 'See what was agreed, what has shipped, and where each payment stands.'
          }
          href="/milestones"
          label="View milestones"
        />
      )}
      <div className="esc-section-head">
        <div>
          <p className="esc-eyebrow">What each payment covers</p>
          <h2>Three milestones. One shared scope.</h2>
        </div>
        <Link href="/scope" className="esc-text-link">
          View signed scope ↗
        </Link>
      </div>
      <div className="esc-stack esc-milestone-list">{cardList}</div>
      <FundsRail totals={d.totals} />
      <FixtureTimeline />
      <section className="esc-panel">
        <div className="esc-section-head">
          <h2>One change needs a decision.</h2>
          <StatusChip status="Proposed" />
        </div>
        <p>
          CO-2 · Responsive ordering layouts. Adds {money(2_000_000n)} to P2 and moves its due date by 4 days. Project end
          stays Dec 19, 2026.
        </p>
        <Link href="/changes" className="esc-text-link">
          Review the impact →
        </Link>
      </section>
      <p className="esc-notice">{strings.global.preview}</p>
    </ScreenFrame>
  );
}