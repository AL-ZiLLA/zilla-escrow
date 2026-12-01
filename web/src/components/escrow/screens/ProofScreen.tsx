'use client';

import Link from 'next/link';
import { useState } from 'react';
import { strings } from '@/lib/copy';
import { canRelease, money } from '@/lib/escrow/model';
import { fixturePhases, partyAddresses } from '@/lib/escrow/fixture-ui';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { ProofPanel } from '@/components/escrow/ProofPanel';
import { hashDocument } from '@/lib/escrow/canonical';
import {
  PageTitle,
  ScreenFrame,
  canAct,
  useScreenRole,
  ViewerNotice,
} from './shared';
import { submitProof } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { TxLiveRegion } from './shared';
import { useAgentSetBinding } from '@/lib/escrow/useAgentSetBinding';
import { AgentTrustChips } from '@/components/escrow/AgentTrustChips';

export function ProofScreen({ demoMode, proofIndex = 1 }: { demoMode: boolean; proofIndex?: number }) {
  const role = useScreenRole(demoMode);
  const { address } = useWallet();
  const d = useFixtureDemo();
  const phases = fixturePhases();
  const parties = partyAddresses();
  const m = d.milestones[proofIndex];
  const [verified, setVerified] = useState<boolean | null>(null);
  const [links, setLinks] = useState('');
  const [posted, setPosted] = useState(false);
  const [selected, setSelected] = useState<string[]>(phases[proofIndex].deliverables.map((x) => x.id));
  const { run, txNote } = useEscrowAction();
  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);
  const { agent: agentAddress, identityId: agentIdentityId } = useAgentSetBinding();

  const pack = { milestone: proofIndex, deliverables: selected, links: links.split('\n').filter(Boolean) };
  const proofHash = hashDocument(pack) as `0x${string}`;

  return (
    <ScreenFrame screen="proof" demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <PageTitle eyebrow="06 · Zilla OS delivery agent" description={strings.proof.meaning}>
        The proof is here.
        <br />
        The decision is yours.
      </PageTitle>
      <TxLiveRegion message={txNote} />
      <MoneySummary totals={d.moneyTotals} />
      <AgentTrustChips agentAddress={agentAddress} agentIdentityId={agentIdentityId} />
      <div className="esc-two-col">
        <ProofPanel
          milestone={m}
          phase={phases[proofIndex]}
          agent={agentAddress ?? parties.agent}
          verified={verified}
          onVerify={() => setVerified(false)}
        />
        <div className="esc-stack">
          <section className="esc-panel">
            <p className="esc-eyebrow">Payment for {m.label}</p>
            <strong className="esc-big-money">{money(m.amount)}</strong>
            <p>{parties.roles.provider} receives this when the client releases or the provider claims after the review window.</p>
            {act && canRelease(m, role) ? (
              <Link href="/release" className="esc-button primary esc-mobile-primary">
                {strings.release.review} →
              </Link>
            ) : null}
            <Link href="/dispute" className="esc-text-link">
              Need a dispute review? →
            </Link>
          </section>
          {act && ['agent', 'provider'].includes(role) && ['Funded', 'Submitted'].includes(m.status) && m.funded === m.amount ? (
            <form
              className="esc-panel esc-form"
              onSubmit={(e) => {
                e.preventDefault();
                void run(strings.proof.post, async (ctx) => {
                  const agreementId = ctx.chain.preparedAgreementId;
                  if (agreementId === null) throw new Error(strings.hero.missing);
                  const uri = links.split('\n').filter(Boolean)[0] ?? '/proof/pack.json';
                  const receipt = await submitProof(
                    ctx.wallet,
                    ctx.publicClient,
                    ctx.chain,
                    ctx.account,
                    agreementId,
                    BigInt(proofIndex),
                    proofHash,
                    uri,
                  );
                  setPosted(true);
                  return receipt;
                }).catch(() => {});
              }}
            >
              <p className="esc-eyebrow">Provider / agent workspace</p>
              <h2>{strings.proof.compose}</h2>
              {phases[proofIndex].deliverables.map((x) => (
                <label className="esc-check" key={x.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(x.id)}
                    onChange={(e) =>
                      setSelected(e.target.checked ? [...selected, x.id] : selected.filter((id) => id !== x.id))
                    }
                  />
                  {x.label}
                </label>
              ))}
              <label>
                File or evidence links, one per line
                <textarea value={links} onChange={(e) => setLinks(e.target.value)} required />
              </label>
              <p className="esc-label">{strings.proof.hash}</p>
              <code>{proofHash}</code>
              <p className="esc-meta">{strings.proof.storage}</p>
              <button type="submit" className="esc-button primary" disabled={!selected.length || posted}>
                {strings.proof.post}
              </button>
              {posted ? <p role="status">{strings.global.preview}</p> : null}
            </form>
          ) : null}
        </div>
      </div>
    </ScreenFrame>
  );
}