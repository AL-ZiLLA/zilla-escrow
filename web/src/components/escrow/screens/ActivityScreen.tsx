'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { strings } from '@/lib/copy';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { formatLogRow, type ActivityRow } from '@/lib/escrow/activity';
import { mapWriteError } from '@/lib/escrow/errors';
import { readEscrowLogs } from '@/lib/escrow/onchain';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { HashValue } from '@/components/escrow/HashValue';
import { MoneySummary } from '@/components/escrow/MoneySummary';
import { PageTitle, ScreenFrame } from './shared';

export function ActivityScreen({ demoMode }: { demoMode: boolean }) {
  const d = useFixtureDemo();
  const { publicClient, appChain } = useWallet();
  const [filter, setFilter] = useState('All');
  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [historyPartial, setHistoryPartial] = useState(false);

  const agreementReady = appChain.preparedAgreementId !== null;
  const fromBlock = appChain.escrow.deployBlock ?? 0n;

  const canFetch = Boolean(publicClient && appChain.escrow.address && agreementReady);

  useEffect(() => {
    if (!canFetch) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch lifecycle
    setLoading(true);
    setLoadError('');
    setHistoryPartial(false);
    void readEscrowLogs(
      publicClient!,
      appChain.escrow.address!,
      fromBlock,
      appChain.preparedAgreementId ?? undefined,
    )
      .then(({ events, partial }) => {
        if (cancelled) return;
        setHistoryPartial(partial);
        setRows(
          events.map((log) => formatLogRow(log.eventName, log.transactionHash, log.blockNumber)),
        );
      })
      .catch((e) => {
        if (!cancelled) setLoadError(mapWriteError(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canFetch, appChain.escrow.address, appChain.preparedAgreementId, fromBlock, publicClient]);

  const visible = rows.filter((r) => filter === 'All' || r.event.includes(filter));

  return (
    <ScreenFrame screen="activity" demoMode={demoMode}>
      <PageTitle eyebrow="10 · Audit timeline" description={strings.activity.intro}>
        Every step.
        <br />
        A shared record.
      </PageTitle>
      <MoneySummary totals={d.moneyTotals} />
      {!agreementReady ? <p className="esc-notice">{strings.hero.missing}</p> : null}
      {agreementReady && historyPartial ? (
        <p className="esc-notice">{strings.activity.partial}</p>
      ) : null}
      <div className="esc-section-head">
        <div className="esc-tabs" aria-label="Filter events">
          {strings.activity.filters.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <section className="esc-panel esc-activity-panel">
        {!canFetch ? null : loading ? <p role="status">{strings.wallet.connecting}</p> : null}
        {loadError ? (
          <p className="esc-error-text esc-activity-error" role="alert">
            {loadError}
          </p>
        ) : null}
        {canFetch && !loading && !loadError && visible.length === 0 ? (
          <>
            <h2>{strings.activity.empty}</h2>
            <p>{demoMode ? strings.global.preview : 'No matching events yet for this agreement on chain.'}</p>
          </>
        ) : null}
        {visible.length > 0 ? (
          <ul className="esc-audit-list">
            {visible.map((row) => (
              <li key={row.id} className="esc-audit-row">
                <div>
                  <h3>{row.event}</h3>
                  <p className="esc-meta">Block {row.blockNumber.toString()}</p>
                </div>
                <HashValue value={row.txHash} kind="tx" source="chain" />
              </li>
            ))}
          </ul>
        ) : null}
        <Link href="/recorded" className="esc-text-link">
          {strings.recorded.live} →
        </Link>
      </section>
    </ScreenFrame>
  );
}