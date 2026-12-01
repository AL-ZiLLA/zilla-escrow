'use client';

import Link from 'next/link';
import { useState } from 'react';
import { isAddress } from 'viem';
import { strings } from '@/lib/copy';
import { FIXTURE, partyAddresses } from '@/lib/escrow/fixture-ui';
import { money, units } from '@/lib/escrow/model';
import { hashDocument } from '@/lib/escrow/canonical';
import { buildCreateInput } from '@/lib/escrow/agreement-input';
import { acceptAgreement, createAgreement } from '@/lib/escrow/onchain';
import { useEscrowAction } from '@/lib/escrow/useEscrowAction';
import { CreateAgreementForm, ScopeRows, type AgreementDraft } from '@/components/escrow/CreateAgreementForm';
import { StatusChip } from '@/components/escrow/StatusChip';
import { HashValue } from '@/components/escrow/HashValue';
import { PageTitle, ScreenFrame, TxLiveRegion, canAct, useScreenRole, ViewerNotice } from './shared';
import { useWallet } from '@/lib/escrow/WalletProvider';

const parties = partyAddresses();

export function CreateScreen({ demoMode, initialAccept = false }: { demoMode: boolean; initialAccept?: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, appChain: chain } = useWallet();
  const { run, txNote } = useEscrowAction();
  const act = canAct(Boolean(address), role === 'viewer' ? ['viewer'] : [role]);
  const [draft, setDraft] = useState<AgreementDraft>({
    title: FIXTURE.agreement.title,
    client: parties.client ?? '',
    provider: parties.provider ?? '',
    agent: parties.agent ?? '',
    arbiter: parties.arbiter ?? '',
    token: chain.usdc.address,
    rows: FIXTURE.agreement.milestones.map((m) => ({
      label: m.title,
      amount: (Number(m.amountBase) / 1e6).toFixed(2),
      due: m.due,
      phase: m.code,
    })),
  });
  const [step, setStep] = useState(initialAccept ? 'proposed' : 'edit');
  const [error, setError] = useState('');
  const [accepted, setAccepted] = useState(false);
  const hash = hashDocument(draft);
  const isParty = ['client', 'provider'].includes(role);

  function review() {
    try {
      if (!draft.title.trim()) throw new Error(strings.validation.required.replace('{field}', strings.create.titleLabel));
      if (![draft.client, draft.provider, draft.arbiter].every((x) => isAddress(x) && !/^0x0{40}$/i.test(x)))
        throw new Error(strings.validation.address);
      setError('');
      setStep('review');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <ScreenFrame screen={initialAccept ? 'accept' : 'create'} demoMode={demoMode}>
      <ViewerNotice connected={Boolean(address)} roles={[role]} />
      <PageTitle eyebrow="03 · Create and accept" description={strings.accept.baseline}>
        Agree before
        <br />
        the work begins.
      </PageTitle>
      <TxLiveRegion message={txNote} />
      {!act || !isParty ? <p className="esc-notice">{strings.create.creatorOnly}</p> : null}
      {step === 'edit' ? (
        <CreateAgreementForm value={draft} error={error} onChange={setDraft} onImport={() => {}} onSubmit={review} />
      ) : (
        <section className="esc-panel">
          <StatusChip status={step === 'active' ? 'Active' : step === 'cancelled' ? 'Cancelled' : 'Proposed'} />
          <h2>{draft.title}</h2>
          <ul className="esc-scope-rows">
            {draft.rows.map((r, i) => (
              <li key={i}>
                <strong>
                  {r.label} · {r.phase}
                </strong>
                <span>{money(units(r.amount))}</span>
              </li>
            ))}
          </ul>
          <p className="esc-big-money">
            Total {money(draft.rows.reduce((n, r) => n + units(r.amount), 0n))}
          </p>
          <p className="esc-label">{strings.create.hash}</p>
          <HashValue value={hash} />
          {step === 'review' && act && isParty ? (
            <div className="esc-actions">
              <button type="button" className="esc-button" onClick={() => setStep('edit')}>
                {strings.global.back}
              </button>
              <button
                type="button"
                className="esc-button primary"
                onClick={() => {
                  void run(strings.create.submit, async (ctx) => {
                    const input = buildCreateInput(draft, hash, ctx.chain);
                    const receipt = await createAgreement(
                      ctx.wallet,
                      ctx.publicClient,
                      ctx.chain,
                      ctx.account,
                      input,
                    );
                    setStep('proposed');
                    return receipt;
                  }).catch(() => {});
                }}
              >
                {strings.create.submit}
              </button>
            </div>
          ) : null}
          {step === 'proposed' && role === 'client' ? (
            <>
              <label className="esc-check">
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                {strings.accept.check}
              </label>
              <button
                type="button"
                className="esc-button primary"
                disabled={!accepted || !act}
                onClick={() => {
                  void run(strings.accept.submit, async (ctx) => {
                    const agreementId = ctx.chain.preparedAgreementId;
                    if (agreementId === null) throw new Error(strings.hero.missing);
                    const receipt = await acceptAgreement(
                      ctx.wallet,
                      ctx.publicClient,
                      ctx.chain,
                      ctx.account,
                      agreementId,
                      hash,
                      draft.agent as `0x${string}`,
                    );
                    setStep('active');
                    return receipt;
                  }).catch(() => {});
                }}
              >
                {strings.accept.submit}
              </button>
            </>
          ) : null}
          {step === 'active' ? (
            <Link className="esc-button primary" href="/agreement">
              {strings.hero.open}
            </Link>
          ) : null}
          {error ? (
            <p className="esc-error-text" role="alert">
              {error}
            </p>
          ) : null}
        </section>
      )}
    </ScreenFrame>
  );
}