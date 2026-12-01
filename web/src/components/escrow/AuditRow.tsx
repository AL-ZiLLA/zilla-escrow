import { date, money, type AuditEvent } from '@/lib/escrow/model';
import { HashValue } from './HashValue';

export function AuditRow({ event: e, milestoneLabel }: { event: AuditEvent; milestoneLabel?: string }) {
  const verb: Record<string, string> = {
    MilestoneFunded: 'Client funded',
    MilestoneReleased: 'Client released payment for',
    ProofSubmitted: 'Agent submitted proof for',
  };
  const text =
    e.summary ||
    `${verb[e.event] || e.event.replace(/([a-z])([A-Z])/g, '$1 $2')} ${
      milestoneLabel || `CO-${(e.change_order_id ?? 0) + 1}`
    }${e.amount ? `: ${money(e.amount)}` : ''}`;
  const hash = e.scope_hash || e.baseline_hash || e.proof_hash;
  const confirmed = Boolean(e.tx_hash && !/^0x0+$/i.test(e.tx_hash));
  return (
    <li className="esc-audit-row">
      <span className="esc-audit-icon" aria-hidden="true">
        {e.event.includes('Funded') || e.event.includes('Released') ? '↗' : e.event.includes('Proof') ? '✓' : '◇'}
      </span>
      <div>
        <h3>{text}</h3>
        <p className="esc-meta">
          {date(e.block_time)} · {new Date(e.block_time).toISOString().slice(11, 16)} UTC · {e.actor_role}
        </p>
        {hash && (
          <p className="esc-meta">
            Document fingerprint <HashValue value={hash} />
          </p>
        )}
      </div>
      <div>
        <p className="esc-meta">{confirmed ? 'On-chain record' : 'Pending confirmation'}</p>
        <HashValue value={e.tx_hash} kind="tx" />
      </div>
    </li>
  );
}