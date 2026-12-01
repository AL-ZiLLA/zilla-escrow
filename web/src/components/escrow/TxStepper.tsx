import {CHAIN_ID, txURL, type Hex, type Receipt, type TxState} from '../../lib/escrow/design-model';
import type { TxStatus } from '../../lib/escrow/model';

export type TxStep = {id:string; label:string; tx:TxState};

export function fromLegacyDemoSteps(
  steps: readonly { id: string; label: string; status: TxStatus; txHash?: string }[],
): TxStep[] {
  return steps.map((step) => ({
    id: step.id,
    label: step.label,
    tx: legacyStatusToTx(step.status, step.txHash),
  }));
}

function legacyStatusToTx(status: TxStatus, txHash?: string): TxState {
  const hash = (txHash ?? `0x${'0'.repeat(64)}`) as Hex;
  const account = `0x${'0'.repeat(40)}` as Hex;
  switch (status) {
    case 'Waiting for wallet':
      return { status: 'waiting' };
    case 'Pending':
      return { status: 'pending', hash, account, chainId: CHAIN_ID as Receipt['chainId'] };
    case 'Confirmed':
      return {
        status: 'confirmed',
        receipt: { hash, chainId: CHAIN_ID as Receipt['chainId'], blockNumber: 1n, status: 'success' },
      };
    case 'Failed':
      return { status: 'failed', message: 'Transaction failed in this preview.', hash };
    default:
      return { status: 'idle' };
  }
}

export function TxStepper({steps}: {steps:readonly TxStep[]}) {
  const label = (s:TxState):string => ({idle:'Ready',waiting:'Waiting for wallet',pending:'Waiting for Arbitrum Sepolia',confirmed:'Confirmed on Arbitrum Sepolia',failed:'Failed',unknown:'Status unknown'})[s.status];
  return <ol className="ze-steps">{steps.map((step,i)=>{
    const tx=step.tx;const hash=tx.status==='confirmed'?tx.receipt.hash:'hash' in tx?tx.hash:null;
    return <li key={step.id}><span aria-hidden="true">{i+1}</span><div><h3>{step.label}</h3>
      <p role="status" aria-live="polite" aria-atomic="true">{label(tx)}</p>
      {tx.status==='failed' && <p>{tx.message}</p>}
      {tx.status==='unknown' && <p>Check the transaction status before trying again.</p>}
      {hash && <a href={txURL(hash)} target="_blank" rel="noreferrer">View transaction on Arbiscan</a>}
      {tx.status==='confirmed' && <p>Block {tx.receipt.blockNumber.toString()}</p>}
    </div></li>;
  })}</ol>;
}
