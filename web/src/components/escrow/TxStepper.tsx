import { txURL, type Hex, type TxState } from '../../lib/escrow/design-model';

export type TxStep = { id: string; label: string; tx: TxState };

function stepLabel(s: TxState): string {
  switch (s.status) {
    case 'idle':
      return 'Ready';
    case 'waiting':
      return 'Waiting for wallet';
    case 'pending':
      return 'Waiting for Arbitrum Sepolia';
    case 'confirmed':
      return 'Confirmed on Arbitrum Sepolia';
    case 'failed':
      return 'Failed';
    case 'unknown':
      return 'Status unknown';
    default:
      return 'Ready';
  }
}

function stepHash(s: TxState): Hex | null {
  if (s.status === 'confirmed') return s.receipt.hash;
  if (s.status === 'pending') return s.hash;
  if (s.status === 'failed' && s.hash) return s.hash;
  return null;
}

export function TxStepper({ steps }: { steps: readonly TxStep[] }) {
  return (
    <ol className="ze-steps">
      {steps.map((step, i) => {
        const tx = step.tx;
        const hash = stepHash(tx);
        const confirmed = tx.status === 'confirmed';
        return (
          <li key={step.id}>
            <span aria-hidden="true">{i + 1}</span>
            <div>
              <h3>{step.label}</h3>
              <p role="status" aria-live="polite" aria-atomic="true">
                {stepLabel(tx)}
              </p>
              {tx.status === 'failed' && <p>{tx.message}</p>}
              {tx.status === 'unknown' && <p>Check the transaction status before trying again.</p>}
              {tx.status === 'pending' && hash ? (
                <p>
                  Submitted hash: <a href={txURL(hash)} target="_blank" rel="noreferrer">{hash.slice(0, 10)}…</a>
                </p>
              ) : null}
              {confirmed && hash ? (
                <>
                  <a href={txURL(hash)} target="_blank" rel="noreferrer">
                    View transaction on Arbiscan
                  </a>
                  <p>Block {tx.receipt.blockNumber.toString()}</p>
                </>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}