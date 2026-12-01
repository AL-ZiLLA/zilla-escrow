import Link from 'next/link';
import { strings } from '@/lib/copy';
import { date, money, type Milestone, type Phase, type Role } from '@/lib/escrow/model';
import { StatusChip } from './StatusChip';
import { TxStepper, type TxStep } from './TxStepper';
import { ErrorState } from './ErrorState';
import { Icon } from './Icon';

export function FundingWorkspace({
  milestone: m,
  phase,
  owed,
  done,
  topup,
  role,
  balance,
  steps,
  onBalance,
  onStep,
  canFund,
  demoMode = false,
}: {
  milestone: Milestone;
  phase: Phase;
  owed: number;
  done: boolean;
  topup: boolean;
  role: Role;
  balance: string;
  steps: TxStep[];
  onBalance: (value: string) => void;
  onStep: (index: number) => void;
  canFund?: boolean;
  demoMode?: boolean;
}) {
  const active = Math.min(steps.filter((s) => s.tx.status === 'confirmed').length, 1);
  return (
    <div className="esc-funding-workspace">
      <section className="esc-funding-card">
        <div className="esc-funding-head">
          <span className="esc-label">{topup ? 'Approved change · CO-2' : 'Milestone payment'} · {phase.code}</span>
          <StatusChip status={done || topup ? 'Funded' : 'Pending'} />
        </div>
        <div className="esc-funding-amount">
          <div>
            <p className="esc-eyebrow">{done ? 'Funding complete' : 'Amount to fund'}</p>
            <strong>{money(done ? 0 : owed)}</strong>
            <p className="esc-funding-purpose">{topup ? 'Extra photo session for P3' : 'Ordering page and pickup time slots'}</p>
            <p>Preview only. No transaction was sent until you sign.</p>
          </div>
          <div className="esc-token-emblem" aria-hidden="true">
            <Icon name={done ? 'check' : 'wallet'} size={30} />
          </div>
        </div>
        <div className="esc-funding-steps">
          <div className="esc-section-head">
            <div>
              <p className="esc-label">Two wallet steps</p>
              <h3>
                {done
                  ? 'Funds held for delivery.'
                  : active === 0
                    ? 'Allow only what this milestone needs.'
                    : 'Now place the funds in escrow.'}
              </h3>
            </div>
            <span className="esc-step-count">{done ? '02 / 02' : `0${active + 1} / 02`}</span>
          </div>
          <TxStepper steps={steps} />
          {done && (
            <Link href="/agreement" className="esc-button primary">
              Back to agreement <Icon name="arrow" size={16} />
            </Link>
          )}
          {role !== 'client' && <p className="esc-notice">Only the client can fund this milestone.</p>}
        </div>
        <div className="esc-funding-scope">
          <div>
            <span className="esc-phase">{phase.code}</span>
            <div>
              <h2>{m.label.replace(/^P\d\s/, '')}</h2>
              <p>{topup ? 'Extra photo session approved in CO-2' : 'Ordering page and pickup time slots'}</p>
            </div>
          </div>
          <ul>
            {phase.deliverables.map((item) => (
              <li key={item.id}>
                <Icon name="check" size={14} />
                {item.label}
              </li>
            ))}
          </ul>
          <div className="esc-funding-meta">
            <span>
              Due date<strong>{date(topup ? '2027-01-22' : m.due)}</strong>
            </span>
            <span>
              Recipient
              <strong>
                Fernwood Design Studio <small>(fictional)</small>
              </strong>
            </span>
          </div>
        </div>
      </section>
      <aside className="esc-funding-aside">
        <section className="esc-panel esc-wallet-balance">
          <div className="esc-section-head">
            <span className="esc-label">Your wallet</span>
            <Icon name="wallet" />
          </div>
          {balance === 'live' ? (
            <p className="esc-meta">Balances refresh from the connected wallet.</p>
          ) : balance === 'offline' ? (
            <p className="esc-meta">{strings.wallet.disconnected}</p>
          ) : (
            <>
              <strong>{money(balance === 'low' ? 250000000 : 5000000000)}</strong>
              <span className="esc-meta">Preview fixture only</span>
            </>
          )}
          {demoMode ? (
            <details className="esc-simulation">
              <summary>
                Preview wallet conditions <Icon name="chevron" size={13} />
              </summary>
              <label className="esc-state-picker">
                Balance state
                <select value={balance} onChange={(e) => onBalance(e.target.value)}>
                  <option value="live">Connected wallet</option>
                  <option value="sufficient">Sufficient test tokens (fixture)</option>
                  <option value="low">Insufficient test tokens</option>
                  <option value="gas">Insufficient gas token</option>
                  <option value="rejected">Wallet rejected</option>
                  <option value="rpc">RPC unavailable</option>
                </select>
              </label>
            </details>
          ) : null}
          {balance !== 'sufficient' && balance !== 'live' && balance !== 'offline' && (
            <ErrorState
              message={balance === 'low' ? `You need ${money(owed)}. Your wallet has ${money(250000000n)}.` : undefined}
              code={
                ({ low: 'InsufficientToken', gas: 'InsufficientGas', rejected: 'UserRejected', rpc: 'RPC' } as Record<
                  string,
                  string
                >)[balance]
              }
              outcome={balance === 'rpc' ? 'Status unknown. Verify the receipt before retrying.' : 'Nothing was sent.'}
              onRetry={() => onBalance('sufficient')}
            />
          )}
          {!done && role === 'client' && canFund && (balance === 'sufficient' || balance === 'live') && (
            <div className="esc-actions">
              {steps.map((step, i) => (
                <button
                  key={step.id}
                  type="button"
                  className="esc-button"
                  disabled={step.tx.status === 'confirmed'}
                  onClick={() => onStep(i)}
                >
                  {step.label}
                </button>
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}