'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { strings } from '@/lib/copy';
import { useFixtureDemo } from '@/lib/escrow/DemoProvider';
import { formatLogRow, type ActivityRow } from '@/lib/escrow/activity';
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

  useEffect(() => {
    if (!publicClient || !appChain.escrow.address) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch lifecycle
    setLoading(true);
    void readEscrowLogs(publicClient, appChain.escrow.address, 0n, appChain.preparedAgreementId ?? undefined)
      .then((logs) => {
        if (cancelled) return;
        const next = logs.map((log) =>
          formatLogRow(log.eventName, log.transactionHash, log.blockNumber),
        );
        setRows(next);
        setLoadError('');
      })
      .catch((e) => {
        if (!cancelled) setLoadError((e as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [publicClient, appChain.escrow.address, appChain.preparedAgreementId]);

  const visible = rows.filter((r) => filter === 'All' || r.event.includes(filter));

  return (
    <ScreenFrame screen="activity" demoMode={demoMode}>
      <PageTitle eyebrow="10 · Audit timeline" description={strings.activity.intro}>
        Every step.
        <br />
        A shared record.
      </PageTitle>
      <MoneySummary totals={d.moneyTotals} />
      <p className="esc-notice">
        {appChain.escrow.address
          ? strings.activity.partial
          : 'Connect to the app chain and configure the escrow address to load on-chain logs.'}
      </p>
      <div className="esc-section-head">
        <div className="esc-tabs" aria-label="Filter events">
          {strings.activity.filters.map((s) => (
            <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>
      <section className="esc-panel">
        {loading ? <p role="status">{strings.wallet.connecting}</p> : null}
        {loadError ? (
          <p className="esc-error-text" role="alert">
            {loadError}
          </p>
        ) : null}
        {!loading && visible.length === 0 ? (
          <>
            <h2>{strings.activity.empty}</h2>
            <p>{demoMode ? strings.global.preview : 'No matching events yet on this chain.'}</p>
          </>
        ) : (
          <ul className="esc-audit-list">
            {visible.map((row) => (
              <li key={row.id} className="esc-audit-row">
                <div>
                  <h3>{row.event}</h3>
                  <p className="esc-meta">Block {row.blockNumber.toString()}</p>
                </div>
                <HashValue value={row.txHash} kind="tx" />
              </li>
            ))}
          </ul>
        )}
        <Link href="/recorded" className="esc-text-link">
          {strings.recorded.live} →
        </Link>
      </section>
    </ScreenFrame>
  );
}