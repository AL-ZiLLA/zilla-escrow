'use client';
import {useEffect,useRef} from 'react';
import {money,short,type Hex,type TxState} from '../../lib/escrow/design-model';
export type ReleaseDialogProps = {open:boolean; amount:bigint; providerName:string; providerAddress:Hex; proofHash:Hex; tx:TxState; onClose:()=>void; onRelease:()=>void};
export function ReleaseDialog(p:ReleaseDialogProps) {
  const dialog=useRef<HTMLDialogElement>(null);
  const priorFocus=useRef<HTMLElement|null>(null);
  const busy=p.tx.status==='waiting'||p.tx.status==='pending';
  useEffect(()=>{
    const d=dialog.current;if(!d)return;
    if(p.open&&!d.open){priorFocus.current=document.activeElement as HTMLElement;d.showModal();d.scrollTop=0;}
    if(!p.open&&d.open){d.close();priorFocus.current?.focus();}
  },[p.open]);
  return <dialog ref={dialog} className="ze-dialog" aria-labelledby="ze-release-title" aria-describedby="ze-release-final" onCancel={e=>{e.preventDefault();if(p.tx.status!=='waiting')p.onClose();}}>
    <h2 id="ze-release-title">Release {money(p.amount)}?</h2>
    <p id="ze-release-final">This is final. Released funds cannot be pulled back.</p>
    <dl><dt>To</dt><dd>{p.providerName}</dd><dt>Provider wallet</dt><dd className="ze-code">{p.providerAddress}</dd><dt>Proof being accepted</dt><dd><details><summary>{short(p.proofHash)}</summary><code className="ze-code">{p.proofHash}</code></details></dd></dl>
    <p>Official test USDC may be frozen by the issuer. The escrow contract cannot override a freeze.</p>
    <p role="status" aria-live="polite">{busy?'Waiting for your transaction.':p.tx.status==='failed'?p.tx.message:''}</p>
    <div className="ze-actions"><button type="button" autoFocus disabled={p.tx.status==='waiting'} onClick={p.onClose}>Cancel</button><button type="button" className="ze-primary" disabled={busy||p.tx.status==='confirmed'||p.tx.status==='unknown'} onClick={p.onRelease}>Release {money(p.amount)}</button></div>
  </dialog>;
}
