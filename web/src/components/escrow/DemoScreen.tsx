/** @deprecated Use components under `screens/` instead. */
'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { isAddress } from 'viem';
import { sample, states, money, date, units, impact, REVIEW_NOW, canAnswer, canClaim, canRefund, canRelease, designTotals, mergeTotals, explorerAddrUrl, CHAIN_ID, type TxStep, type TxStatus, type Sample } from '@/lib/escrow/model';
import { strings } from '@/lib/copy';
import { EscrowShell } from './EscrowShell';
import { HeroArt } from './HeroArt';
import { hashDocument } from '@/lib/escrow/canonical';
import { useDemo } from '@/lib/escrow/DemoProvider';
import { errors } from '@/lib/escrow/errors';
import { FundsRail } from './FundsRail';
import { FundingWorkspace } from './FundingWorkspace';
import { Icon } from './Icon';
import { MoneySummary } from './MoneySummary';
import { NextActionCard } from './NextActionCard';
import { MilestoneCard } from './MilestoneCard';
import { BaselineTimeline } from './BaselineTimeline';
import { StatusChip } from './StatusChip';
import { HashValue } from './HashValue';
import { ProofPanel } from './ProofPanel';
import { ReleaseDialog } from './ReleaseDialog';
import { TxStepper, fromLegacyDemoSteps } from './TxStepper';
import { ChangeOrderForm, type ChangeDraft } from './ChangeOrderForm';
import { ImpactPanel } from './ImpactPanel';
import { DisputePanel } from './DisputePanel';
import { AuditRow } from './AuditRow';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { Skeletons } from './Skeletons';
import { CreateAgreementForm, ScopeRows, type AgreementDraft } from './CreateAgreementForm';
import { deployment } from '@/lib/escrow/deployment';
import { short } from '@/lib/escrow/model';

export type Screen = 'landing'|'connect'|'create'|'accept'|'agreement'|'milestones'|'timeline'|'fund'|'proof'|'release'|'changes'|'dispute'|'activity'|'scope'|'states';
const tabs = [['Overview','/agreement'],['Milestones','/milestones'],['Timeline','/timeline'],['Changes','/changes'],['Activity','/activity'],['Scope','/scope']];
const a = sample.escrow.agreement;
function Title({ eyebrow, children, description }: { eyebrow: string; children: ReactNode; description?: string }) {
  return <div className="esc-page-title"><p className="esc-eyebrow">{eyebrow}</p><h1>{children}</h1>{description && <p>{description}</p>}</div>;
}
function Rules() { return <details className="esc-rules" open><summary>How held funds can move</summary><ul><li>The client can release after proof, or either party can open a dispute.</li><li>After 14 days from proof, the provider may claim with a transaction.</li><li>Without proof, the client may take back funds after the due date plus 7 days.</li><li>The provider can voluntarily return funds. A demo arbiter may split disputed funds.</li></ul></details>; }
function SampleNotice({ children }: { children: ReactNode }) { return <p className="esc-notice" role="status">{children} {strings.global.preview}</p>; }

export function DemoScreen({ screen, proofIndex = 1 }: { screen: Screen; proofIndex?: number }) {
  const d = useDemo();
  const [notice, setNotice] = useState('');
  const nav = (path: string) => { window.location.href = path; };
  const address = d.role === 'viewer' || screen === 'landing' || screen === 'connect' ? undefined : a[d.role];
  const cardList = d.milestones.map((m, i) => {
    const tx = sample.escrow.audit_timeline.findLast(e => e.milestone_index === i && e.event === (m.status==='Released'?'MilestoneReleased':'MilestoneFunded'));
    return <MilestoneCard key={m.index} milestone={m} phase={sample.scope.phases[i]} role={d.role} moneyTx={tx?.tx_hash}/>;
  });
  return <EscrowShell screen={screen} role={d.role} address={address} onConnect={() => nav('/connect')}>{screen !== 'landing' && <div className="esc-breadcrumb"><Link href="/">{strings.global.brand}</Link><span>/</span><Link href="/agreement">Agreement 001</Link><span className="esc-breadcrumb-end"><Icon name="scope" size={13}/> Signed scope · v2</span></div>}
    {d.role === 'viewer' && screen !== 'landing' && <p className="esc-notice">Read-only viewer. This wallet is not an agreement party. You can inspect the scope, funds and history.</p>}
    {notice && <SampleNotice>{notice}</SampleNotice>}
    {screen === 'landing' && <Landing/>}
    {screen === 'connect' && <Connect onNotice={setNotice}/>}
    {(screen === 'create' || screen === 'accept') && <Create initialAccept={screen === 'accept'} onNotice={setNotice}/>}
    {['agreement','milestones','timeline','scope'].includes(screen) && <><div className="esc-agreement-title"><Title eyebrow="Agreement 001 · Saltmarsh Coffee Roasters (fictional)">Website rebuild &<br/>online ordering.</Title><div><StatusChip status="Active"/><p className="esc-meta">v2 · 1 change approved</p><p className="esc-meta">Provider<br/><strong>Fernwood Design Studio (fictional)</strong></p></div></div><MoneySummary totals={d.moneyTotals}/><nav className="esc-tabs" aria-label="Agreement sections">{tabs.map(([label,path]) => <Link key={path} href={path} aria-current={path === `/${screen}` ? 'page' : undefined}>{label}{label === 'Changes' && <span>1</span>}</Link>)}</nav>
      {screen === 'agreement' && <>{d.role === 'client' && !d.released ? <NextActionCard title="Site design is ready for your review." description={`Inspect the agent’s proof, then release ${money(3500000000n)} when you accept the work.`} href="/proof" label="Review delivery"/> : <NextActionCard eyebrow="Agreement overview" title={d.released ? 'Site design payment previewed.' : 'Keep the next step clear.'} description={d.role === 'provider' ? 'Review your open milestones, proof submissions and upcoming claim windows.' : 'See what was agreed, what has shipped, and where each payment stands.'} href="/milestones" label="View milestones"/>}<div className="esc-section-head"><div><p className="esc-eyebrow">What each payment covers</p><h2>Four milestones. One shared scope.</h2></div><Link href="/scope" className="esc-text-link">View signed scope ↗</Link></div><div className="esc-stack esc-milestone-list">{cardList}</div><FundsRail totals={d.totals}/><BaselineTimeline data={sample}/><section className="esc-panel"><div className="esc-section-head"><h2>One change needs a decision.</h2><StatusChip status="Proposed"/></div><p>CO-2 · Extra photo pass for launch. Adds {money(500000000n)} to P3 and moves its due date by 7 days. Project end stays Jan 29, 2027.</p><Link href="/changes" className="esc-text-link">Review the impact →</Link></section></>}
      {screen === 'milestones' && <div className="esc-stack">{cardList}</div>}{screen === 'timeline' && <BaselineTimeline data={sample}/>}{screen === 'scope' && <Scope/>}</>}
    {screen === 'fund' && <Fund onNotice={setNotice}/>}{screen === 'proof' && <ProofScreen index={proofIndex} onNotice={setNotice}/>}{screen === 'release' && <Release onNotice={setNotice}/>}{screen === 'changes' && <Changes onNotice={setNotice}/>}{screen === 'dispute' && <Disputes onNotice={setNotice}/>}{screen === 'activity' && <Activity/>}{screen === 'states' && <SystemStates/>}
    </EscrowShell>;
}

function Landing() {
  const [gate, setGate] = useState(1);
  return (
    <>
      <section className="esc-hero">
        <div>
          <p className="esc-eyebrow">{strings.hero.eyebrow}</p>
          <h1>
            {strings.hero.line1}
            <br />
            {strings.hero.line2}
            <br />
            <span>{strings.hero.line3}</span>
          </h1>
          <p className="esc-hero-lede">{strings.hero.body}</p>
          <div className="esc-actions">
            <Link className="esc-button primary" href="/agreement">
              {strings.hero.open}
            </Link>
            <Link className="esc-button" href="/connect">
              {strings.hero.connect}
            </Link>
          </div>
          <p className="esc-meta">
            <Link href="/recorded">See the {deployment.txCount} real testnet transactions →</Link>
          </p>
        </div>
        <HeroArt />
        <div className="esc-gate">
          <div className="esc-gate-top">
            <span className="esc-label">The approval gate</span>
            <StatusChip status={['Proposed', 'Funded', 'Submitted', 'Released'][gate]} />
          </div>
          <p className="esc-label">P2 · Site design · Fictional sample</p>
          <strong className="esc-gate-amount">{money(3500000000n)}</strong>
          <div className="esc-gate-flow">
            <span>
              Client
              <br />
              <small>funds</small>
            </span>
            <span className="esc-gate-line" />
            <div className="esc-gate-center">
              {gate === 3 ? '✓' : 'Ⅱ'}
              <small>{gate === 3 ? 'Released' : 'Held in escrow'}</small>
            </div>
            <span className="esc-gate-line" />
            <span>
              Provider
              <br />
              <small>delivers</small>
            </span>
          </div>
          <MotionGateProof gate={gate} />
          <button type="button" className="esc-button" onClick={() => setGate((gate + 1) % 4)}>
            Explore next step <span aria-hidden="true">→</span>
          </button>
          <p className="esc-meta">Illustration only · test tokens, no value</p>
        </div>
      </section>
      <ol className="esc-process">
        {[
          ['01', 'Agree scope', 'Both parties accept the exact scope.'],
          ['02', 'Fund milestone', 'The payment is held in escrow.'],
          ['03', 'Agent proves delivery', 'Evidence is matched to the scope.'],
          ['04', 'Client releases', 'One approval pays the provider.'],
        ].map(([n, t, p]) => (
          <li key={n}>
            <span>{n}</span>
            <h2>{t}</h2>
            <p>{p}</p>
          </li>
        ))}
      </ol>
      <section className="esc-why">
        <p className="esc-eyebrow">Why onchain</p>
        <div className="esc-columns-three">
          {[
            ['A shared record', 'Scope acceptance and changes leave an onchain event trail.'],
            ['Visible held funds', 'Both parties can inspect money held by the contract.'],
            ['Rules for every exit', 'Release, claim, refund or dispute determine how funds move.'],
          ].map(([t, p]) => (
            <div key={t}>
              <h2>{t}</h2>
              <p>{p}</p>
            </div>
          ))}
        </div>
        <p className="esc-meta">
          Escrow{' '}
          <a href={explorerAddrUrl(deployment.escrow)} target="_blank" rel="noreferrer">
            <code>{short(deployment.escrow)}</code> on Arbiscan ↗
          </a>{' '}
          · <Link href="/recorded">See the {deployment.txCount} real testnet transactions →</Link>
        </p>
      </section>
    </>
  );
}

function MotionGateProof({ gate }: { gate: number }) {
  return (
    <div className="esc-gate-proof">
      <span aria-hidden="true">◇</span>
      <div>
        <strong>{gate >= 2 ? 'Delivery evidence submitted' : 'Funds wait for the work'}</strong>
        <p>
          {gate === 3
            ? 'Client accepted the work in this illustration.'
            : gate === 2
              ? 'The client reviews. The agent cannot release.'
              : 'No payment to the provider yet.'}
        </p>
      </div>
    </div>
  );
}

function Connect({ onNotice }: { onNotice: (s:string) => void }) {
  const d = useDemo();
  const [state,setState] = useState('disconnected');
  return <><Title eyebrow="02 · Wallet" description="A wallet is how you sign and pay. This demo uses free test tokens.">Your wallet.<br/>Your approval.</Title><div className="esc-two-col"><section className="esc-panel"><p className="esc-eyebrow">Choose a connection · UI only</p><h2>Connect to Arbitrum Sepolia.</h2><div className="esc-stack"><button className="esc-wallet-option" onClick={() => setState('connecting')}><span>Browser wallet</span><small>Injected wallet · preview connection →</small></button><button className="esc-wallet-option" onClick={() => onNotice('QR wallet connection is a future integration.')}><span>QR wallet connection</span><small>Future · no connector configured</small></button></div><label className="esc-state-picker">Connection state<select value={state} onChange={e=>setState(e.target.value)}>{['disconnected','not installed','connecting','connected','wrong network','rejected'].map(s=><option key={s}>{s}</option>)}</select></label><div aria-live="polite">{state === 'not installed' && <p>Install a compatible browser wallet, then reload this page. No transaction has been sent.</p>}{state === 'connecting' && <><p>Waiting for wallet approval · UI preview</p><button className="esc-button" onClick={()=>setState('connected')}>Preview connected</button></>}{state === 'wrong network' && <><ErrorState code="WrongNetwork"/><button className="esc-button primary" onClick={()=>setState('connected')}>Switch to Arbitrum Sepolia</button><p className="esc-meta">UI preview only. No network request.</p></>}{state === 'rejected' && <ErrorState code="UserRejected" onRetry={()=>setState('connecting')}/>}{state === 'connected' && <><StatusChip status="Confirmed" detail="Preview connection"/><p>Agreement role: {d.role}. Role is selected for this preview, not detected from a wallet.</p><HashValue value={d.role === 'viewer' ? states.empty_connected_no_agreements.wallet.address : a[d.role]} kind="address"/><Link className="esc-button primary" href="/agreement">Open agreement</Link></>}</div></section><section className="esc-panel"><p className="esc-eyebrow">Before you sign</p><h2>Free tokens. Clear steps.</h2><p>Chain ID <code>{CHAIN_ID}</code>. Test ETH pays network fees. Official test USDC funds milestones. Neither has real value here.</p><p>{strings.faucet.help}</p><button className="esc-button" disabled>{strings.faucet.ETH}</button><button className="esc-button" disabled>{strings.faucet.USDC}</button><p className="esc-meta">No analytics. This UI preview never requests a signature.</p></section></div></>;
}

function Create({ initialAccept, onNotice }: { initialAccept:boolean; onNotice:(s:string)=>void }) {
  const d = useDemo();
  const [draft,setDraft] = useState<AgreementDraft>({title:sample.scope.title, client:a.client,provider:a.provider,agent:a.agent,arbiter:a.arbiter,token:sample.escrow.token.address,rows:sample.escrow.milestones.slice(0,3).map(m=>({label:m.label,amount:(m.amount/1e6).toFixed(2),due:m.due,phase:m.phase_ref}))});
  const [step,setStep] = useState(initialAccept ? 'proposed' : 'edit');
  const [error,setError] = useState('');
  const [accepted,setAccepted] = useState(false);
  const [mismatch,setMismatch] = useState(false);
  const hash = hashDocument(draft);
  const isParty = ['client','provider'].includes(d.role);
  function review() {
    try {
      if (!draft.title.trim()) throw new Error('Enter a scope title.');
      if (![draft.client,draft.provider,draft.arbiter].every(x=>isAddress(x) && !/^0x0{40}$/i.test(x))) throw new Error('Enter valid, nonzero party addresses.');
      if (draft.agent && !isAddress(draft.agent)) throw new Error('Enter a valid agent address or leave it blank.');
      const roles=[draft.client,draft.provider,draft.arbiter,...(draft.agent && !/^0x0{40}$/i.test(draft.agent) ? [draft.agent] : [])].map(x=>x.toLowerCase());
      if (new Set(roles).size !== roles.length) throw new Error('Use different wallets for each role. This UI follows the stricter brief rule.');
      if (!isAddress(draft.token)) throw new Error('Enter a valid token address.');
      if (!draft.rows.length || draft.rows.length > 64) throw new Error('Use between 1 and 64 milestones.');
      draft.rows.forEach(r=>{ if (units(r.amount) <= 0n) throw new Error('Each milestone needs an amount above zero.'); if (!r.due || Date.parse(r.due) <= Date.parse('2026-10-28T00:00:00Z')) throw new Error('Each due date must be after the creation preview date, Oct 27, 2026.'); });
      setError('');setStep('review');
    } catch(e) { setError((e as Error).message); }
  }
  function importScope(text:string) {
    try { const s=JSON.parse(text) as Sample; if(!Array.isArray(s.scope.phases)||!Array.isArray(s.escrow.milestones)) throw new Error();
      setDraft({title:s.scope.title,client:s.escrow.agreement.client,provider:s.escrow.agreement.provider,agent:s.escrow.agreement.agent,arbiter:s.escrow.agreement.arbiter,token:s.escrow.token.address,rows:s.escrow.milestones.map(m=>({label:m.label,amount:(m.amount/1e6).toFixed(2),due:m.due,phase:m.phase_ref}))});setError('');
    } catch { setError('Use a valid sample-agreement.json with scope phases, agreement wallets and milestones.'); }
  }
  return <><Title eyebrow="03 · Create & accept" description="A fingerprint ties acceptance to this exact scope, its prices and its dates.">Agree before<br/>the work begins.</Title><p className="esc-notice">Creation preview date: Oct 27, 2026. The editable scope fingerprint below is computed locally. The token address is a placeholder; creation is simulated.</p>{!isParty && <p className="esc-notice">Only a client or provider can create an agreement. Use the role selector to preview those actions.</p>}
    {step === 'edit' ? <CreateAgreementForm value={draft} error={error} onChange={setDraft} onImport={importScope} onSubmit={review}/> : <section className="esc-panel"><StatusChip status={step === 'active' ? 'Active' : step === 'cancelled' ? 'Cancelled' : 'Proposed'}/><h2>{draft.title}</h2><p>Prepared for Saltmarsh Coffee Roasters (fictional) by Fernwood Design Studio (fictional) · v1</p><ul className="esc-scope-rows">{draft.rows.map((r,i)=><li key={i}><strong>{r.label} · {r.phase}</strong><span>{money(units(r.amount))}</span><time>{date(r.due)}</time></li>)}</ul><p className="esc-big-money">Total {money(draft.rows.reduce((n,r)=>n+units(r.amount),0n))}</p><p className="esc-label">Fingerprint of this exact document</p><HashValue value={hash}/><p>This fingerprint is a UI document preview. The production adapter must use the repository’s canonical scope shape before recording it onchain.</p><details><summary>Party and token addresses</summary>{(['client','provider','agent','arbiter','token'] as const).map(r=><p key={r}>{r} <HashValue value={draft[r] || 'Not assigned'} kind="address"/></p>)}</details>
      {step === 'review' && <div className="esc-actions"><button className="esc-button" onClick={()=>setStep('edit')}>Edit scope</button><button className="esc-button primary" disabled={!isParty} onClick={()=>{setStep('proposed');onNotice('Agreement proposed by provider in this fixture.');}}>Create agreement · preview</button></div>}
      {step === 'proposed' && <><p className="esc-notice">Waiting for Saltmarsh Coffee Roasters (fictional) to accept this exact scope. Creator in this fixture: provider.</p><Link className="esc-text-link" href="/accept">Open acceptance preview ↗</Link><p className="esc-meta">Share link is a fixed fixture preview, not a saved custom proposal.</p>{d.role === 'provider' && <button className="esc-button" onClick={()=>setStep('cancelled')}>Cancel before acceptance</button>}{d.role === 'client' && <><label className="esc-check"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/>I accept this scope, these amounts and dates</label><label className="esc-check"><input type="checkbox" checked={mismatch} onChange={e=>setMismatch(e.target.checked)}/>Preview scope fingerprint mismatch</label><button className="esc-button primary" disabled={!accepted} onClick={()=>mismatch ? setError(errors.HashMismatch) : (setStep('active'),onNotice('Scope acceptance previewed.'))}>Accept exact scope</button></>}</>}{error && <p className="esc-error-text" role="alert">! {error}</p>}{step === 'active' && <Link className="esc-button primary" href="/agreement">Open sample active agreement</Link>}</section>}</>;
}

function Fund({ onNotice }: { onNotice:(s:string)=>void }) {
  const d = useDemo();
  const [target,setTarget]=useState('P4');
  const [topupDone,setTopupDone]=useState(false);
  const isTopup=target==='topup';
  const m = sample.escrow.milestones[isTopup?2:3];
  const owed=isTopup?500000000:1800000000;
  const done=isTopup?topupDone:d.funded;
  const totals=isTopup?{...d.totals,contract_total:d.totals.contract_total+500000000,escrow_balance:d.totals.escrow_balance+(topupDone?500000000:0),unfunded:d.totals.unfunded+(topupDone?0:500000000)}:d.totals;
  const [balance,setBalance]=useState('sufficient');
  const [steps,setSteps]=useState<TxStep[]>([{id:'approve',label:`Allow escrow to use ${money(1800000000n)}`,status:'Ready'},{id:'fund',label:'Fund P4 into escrow',status:'Ready'}]);
  function advance(index:number) {
    const next:Record<TxStatus,TxStatus>={'Ready':'Waiting for wallet','Waiting for wallet':'Pending','Pending':'Confirmed','Confirmed':'Confirmed','Failed':'Waiting for wallet'};
    const status=next[steps[index].status];
    setSteps(steps.map((s,i)=>i===index?{...s,status}:s));
    if(index===1 && status==='Confirmed') {if(isTopup)setTopupDone(true);else d.setFunded(true);onNotice(`${isTopup?'P3 top-up':'P4 funding'} confirmation previewed. Money summary updated locally.`);}
  }
  return <><div className="esc-funding-titlebar"><Title eyebrow="Payments / Fund a milestone" description="A clear amount. Two wallet steps. Held until the work is accepted.">Fund the next milestone.</Title><label className="esc-state-picker esc-payment-picker">Milestone<select aria-label="Funding fixture" value={target} onChange={e=>{const topup=e.target.value==='topup';setTarget(e.target.value);setSteps([{id:'approve',label:`Allow escrow to use ${money(topup?500000000n:1800000000n)}`,status:'Ready'},{id:'fund',label:topup?'Fund P3 top-up into escrow':'Fund P4 into escrow',status:'Ready'}]);}}><option value="P4">P4 · Online ordering</option><option value="topup">P3 · Approved change top-up</option></select></label></div>{isTopup&&<p className="esc-notice">Separate fixture: CO-2 is approved. P3 is {money(5000000000n)}, with {money(4500000000n)} held and {money(500000000n)} to add. Project total: {money(12300000000n)}. The signed baseline stays unchanged.</p>}<MoneySummary totals={designTotals(totals)}/><FundingWorkspace milestone={m} phase={sample.scope.phases[isTopup?2:3]} owed={owed} done={done} topup={isTopup} role={d.role} balance={balance} steps={steps} onBalance={setBalance} onStep={advance}/></>;

}

function ProofScreen({ onNotice, index }: { onNotice:(s:string)=>void; index:number }) {
  const d=useDemo(); const m=d.milestones[index]; const [verified,setVerified]=useState<boolean|null>(null); const [links,setLinks]=useState(''); const [posted,setPosted]=useState(false); const [selected,setSelected]=useState<string[]>(sample.scope.phases[index].deliverables.map(x=>x.id));
  const pack={milestone:index,deliverables:selected,links:links.split('\n').filter(Boolean)};
  return <><Title eyebrow="06 · Zilla OS delivery agent" description="Evidence is assembled by the agent. Acceptance stays with the client.">The proof is here.<br/>The decision is yours.</Title><MoneySummary totals={d.moneyTotals}/><div className="esc-two-col"><ProofPanel milestone={m} phase={sample.scope.phases[index]} agent={a.agent} verified={verified} onVerify={()=>setVerified(false)}/><div className="esc-stack"><section className="esc-panel"><p className="esc-eyebrow">Payment for {m.label}</p><strong className="esc-big-money">{money(m.amount)}</strong><p>Fernwood Design Studio (fictional) receives this when the client releases or the provider claims after the review window.</p>{canRelease(m,d.role) && <Link href="/release" className="esc-button primary esc-mobile-primary">Review release →</Link>}<Link href="/dispute" className="esc-text-link">Need a dispute review? →</Link></section>{['agent','provider'].includes(d.role) && ['Funded','Submitted'].includes(m.status) && m.funded===m.amount && <form className="esc-panel esc-form" onSubmit={e=>{e.preventDefault();setPosted(true);onNotice('Proof submission previewed. A real submission restarts the 14-day review window.');}}><p className="esc-eyebrow">Provider / agent workspace</p><h2>Compose a proof pack.</h2>{sample.scope.phases[index].deliverables.map(x=><label className="esc-check" key={x.id}><input type="checkbox" checked={selected.includes(x.id)} onChange={e=>setSelected(e.target.checked?[...selected,x.id]:selected.filter(id=>id!==x.id))}/>{x.label}</label>)}<label>File or evidence links, one per line<textarea value={links} onChange={e=>setLinks(e.target.value)} required/></label><p className="esc-label">Local pack fingerprint</p><HashValue value={hashDocument(pack)}/><p className="esc-meta">Pack storage is UI only. No files are uploaded. Production must store the exact bytes and a retrievable URI.</p><button className="esc-button primary" disabled={!selected.length || posted}>Submit proof · preview</button>{posted && <p role="status">Preview submitted. No onchain proof was replaced.</p>}</form>}</div></div></>;
}

function Release({ onNotice }: { onNotice:(s:string)=>void }) {
  const d=useDemo();const [open,setOpen]=useState(false);
  return <><Title eyebrow="07 · Client approval gate" description="Confirm the work and recipient once, then release the held payment.">Accept the work.<br/>Release the payment.</Title><MoneySummary totals={d.moneyTotals}/><section className="esc-panel esc-release"><StatusChip status={d.released?'Released':'Submitted'} detail={d.released?'UI preview':'Needs your review'}/><h2>P2 Site design</h2><p className="esc-big-money">{money(3500000000n)}</p><p>Recipient: Fernwood Design Studio (fictional)</p><HashValue value={a.provider} kind="address"/><ul>{sample.scope.phases[1].deliverables.map(x=><li key={x.id}>{x.label}</li>)}</ul><p className="esc-notice">This is final. Released funds cannot be pulled back.</p><HashValue value={sample.escrow.milestones[1].proof!.proof_hash}/>{!d.released && <button className="esc-button primary esc-mobile-primary" disabled={!canRelease(d.milestones[1],d.role)} onClick={()=>setOpen(true)}>Review release</button>}{d.released && <SampleNotice>Release confirmation previewed. In escrow: {money(d.totals.escrow_balance)}. Released: {money(d.totals.released)}. A real receipt link appears only after integration confirms it.</SampleNotice>}<Link className="esc-text-link" href="/proof">Back to proof →</Link><Rules/></section><ReleaseDialog open={open} amount={BigInt(sample.escrow.milestones[1].amount)} providerAddress={a.provider as `0x${string}`} providerName={a.roles.provider} proofHash={sample.escrow.milestones[1].proof!.proof_hash as `0x${string}`} tx={{status:'idle'}} onClose={()=>setOpen(false)} onRelease={()=>{d.setReleased(true);setOpen(false);onNotice('P2 release confirmation previewed.');}}/></>;
}

function Changes({ onNotice }: { onNotice:(s:string)=>void }) {
  const d=useDemo();const co=sample.escrow.change_orders[1];
  const [draft,setDraft]=useState<ChangeDraft>({target:'2',cost:'500.00',due:'2027-01-22',reason:sample.scope.change_requests[1].description,scope:'One extra product photo session before launch.'});
  const [mode,setMode]=useState('approval'); const [status,setStatus]=useState('Proposed'); const [checked,setChecked]=useState(false);const [error,setError]=useState('');
  const [proposed,setProposed]=useState(false);
  let delta=0n;try {delta=units(draft.cost);}catch{}
  const target=draft.target==='new'?'new':Number(draft.target);
  const safeDue=/^\d{4}-\d{2}-\d{2}$/.test(draft.due)?draft.due:'2027-01-22';
  const view=impact(mode==='approval'?2:target,mode==='approval'?500000000n:delta,mode==='approval'?'2027-01-22':safeDue);
  function submit() {
    try {const value=units(draft.cost);if(target==='new' && value<=0n) throw new Error('A new milestone needs an amount above zero.');const m=typeof target==='number'?sample.escrow.milestones[target]:null;if(!draft.due || (m && draft.due < m.due)) throw new Error('Due dates cannot move earlier.');if(!m && Date.parse(draft.due)<=Date.parse(REVIEW_NOW)) throw new Error('A new milestone needs a future due date.');if(m&&value===0n&&draft.due===m.due) throw new Error(errors.NoOp);setError('');setProposed(true);}catch(e){setError((e as Error).message);}
  }
  return <><Title eyebrow="08 · Changes" description="Price, scope and dates move only when both parties agree. The signed baseline stays frozen.">See the impact.<br/>Then decide.</Title><MoneySummary totals={designTotals(status==='Approved'?mergeTotals(d.totals,{contract_total:d.totals.contract_total+500000000,unfunded:d.totals.unfunded+500000000}):d.totals)}/><div className="esc-tabs" aria-label="Change view"><button aria-pressed={mode==='approval'} onClick={()=>setMode('approval')}>Review CO-2</button><button aria-pressed={mode==='request'} onClick={()=>setMode('request')}>Request a change</button></div><div className="esc-two-col"><div className="esc-stack">{mode==='request' ? ['client','provider'].includes(d.role) ? <><ChangeOrderForm value={draft} milestones={d.milestones} error={error} onChange={v=>{setDraft(v);setProposed(false);}} onSubmit={submit}/>{proposed && <section className="esc-panel"><h2>Review your change request</h2><p>{draft.reason}</p><p>{draft.scope}</p><p>Proposed by {d.role}. Only the other party can approve.</p><button className="esc-button primary" onClick={()=>{onNotice('Change request proposal previewed.');setProposed(false);}}>Propose change · preview</button></section>}</> : <p className="esc-notice">Only the client or provider can request a change.</p> : <section className="esc-panel"><StatusChip status={status}/><p className="esc-eyebrow">CO-2 · Proposed by provider · Based on v2</p><h2>Extra photo pass for launch.</h2><p>{sample.scope.change_requests[1].description}</p><HashValue value={co.new_scope_hash}/><p className="esc-meta">Reason URI: {co.reason_uri} · synthetic</p><p className="esc-notice">P3 moves by 7 days. P4 and the project end do not move. Dependencies may need a separate change order.</p><label className="esc-state-picker">Change state<select value={status} onChange={e=>{setStatus(e.target.value);setChecked(false);}}>{['Proposed','Approved','Declined','Withdrawn','Stale'].map(s=><option key={s}>{s}</option>)}</select></label>{status==='Stale' && <ErrorState code="StaleChangeOrder"/>}{status==='Proposed' && canAnswer(co,d.role,2) && <><label className="esc-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>I approve this change to scope, price and timeline</label><div className="esc-actions"><button className="esc-button primary" disabled={!checked} onClick={()=>{setStatus('Approved');onNotice('CO-2 approval previewed. A real approval would create v3 and require a 500.00 USDC P3 top-up.');}}>Approve change</button><button className="esc-button" onClick={()=>{setStatus('Declined');onNotice('Change declined in the preview.');}}>Decline</button></div></>}{status==='Proposed' && d.role==='provider' && <button className="esc-button" onClick={()=>{setStatus('Withdrawn');onNotice('Change withdrawn in the preview.');}}>Withdraw request</button>}{status==='Approved' && <p className="esc-notice">500.00 USDC top-up would be due on P3. Integration should refresh its amount and owed balance before funding. P3 is Funded; if this were Submitted, added cost would reopen it for new proof.</p>}</section>}<section className="esc-panel"><StatusChip status="Approved"/><h3>CO-1 · Add online ordering</h3><p>Approved by provider after client proposal. +1,800.00 USDC. End date Jan 15 → Jan 29, 2027 · +14 days. v1 → v2.</p><Link href="/fund" className="esc-text-link">Fund P4 →</Link></section></div><ImpactPanel value={view}/></div></>;
}

function Disputes({ onNotice }: { onNotice:(s:string)=>void }) {
  const d=useDemo();const [opened,setOpened]=useState(false);const [refunded,setRefunded]=useState(false);const [resolved,setResolved]=useState(false);const [amount,setAmount]=useState(3000000000n);const [scenario,setScenario]=useState('current');const [confirm,setConfirm]=useState('');
  const now=scenario==='eligible'?'2027-01-22T00:00:01Z':REVIEW_NOW;const m=sample.escrow.milestones[2];const p2=sample.escrow.milestones[1];
  function ask(action:string) {setConfirm(action);}
  return <><Title eyebrow="09 · Disputes & refunds" description="Clear paths when work or payment needs attention. The arbiter can split only what is held.">A pause.<br/>A path forward.</Title><MoneySummary totals={designTotals(refunded||resolved?mergeTotals(d.totals,{escrow_balance:d.totals.escrow_balance-4500000000,released:d.totals.released+(resolved?Number(amount):0),refunded:d.totals.refunded+(refunded?4500000000:4500000000-Number(amount))}):d.totals)}/><div className="esc-tabs"><button onClick={()=>{setOpened(false);setResolved(false);setRefunded(false);}}>Before dispute</button><button onClick={()=>{setOpened(true);setResolved(false);}}>Disputed fixture</button><button onClick={()=>{setOpened(true);setResolved(true);}}>Resolved fixture</button></div><div className="esc-two-col"><div className="esc-stack">{refunded ? <section className="esc-panel"><StatusChip status="Refunded"/><h2>P3 funds returned in this preview.</h2><p>4,500.00 USDC returned to Saltmarsh Coffee Roasters (fictional).</p><HashValue value={a.client} kind="address"/><p className="esc-meta">No transaction was sent. A real receipt link appears after integration.</p></section> : <DisputePanel held={4500000000n} arbiter={a.arbiter} role={d.role} providerAmount={amount} opened={opened} resolved={resolved} onAmount={v=>{try{const n=units(v);setAmount(n<0n?0n:n>4500000000n?4500000000n:n);}catch{setAmount(0n);}}} onOpen={()=>ask('Open dispute and freeze 4,500.00 USDC')} onResolve={()=>ask('Resolve dispute with this split')}/>}{resolved && <section className="esc-panel"><StatusChip status="Resolved"/><p>Provider: {money(amount)} · Client: {money(4500000000n-amount)}</p><p className="esc-meta">Separate resolved fixture · Jan 20, 2027. Placeholder transaction:</p><HashValue value={states.resolved_milestone.tx_hash} kind="tx"/></section>}{opened && !resolved && <p className="esc-meta">Separate dispute fixture: opened by client {date(states.disputed_milestone.opened_at)}. <HashValue value={states.disputed_milestone.tx_hash} kind="tx"/></p>}</div><section className="esc-panel"><p className="esc-eyebrow">Other exits</p><h2>When a refund or claim unlocks.</h2><label className="esc-state-picker">Time preview<select value={scenario} onChange={e=>setScenario(e.target.value)}><option value="current">Dec 16, 2026 · not yet eligible</option><option value="eligible">Jan 22, 2027 · after both windows</option></select></label><article className="esc-refund"><h3>Client · Take back P3 funds</h3><p>No proof delivered. Unlocks strictly after Jan 22, 2027, 00:00 UTC, 7 days after its due date.</p><button className="esc-button" disabled={!canRefund(m,d.role,now)||opened||refunded} onClick={()=>ask('Return 4,500.00 USDC to the client')}>Take back funds</button></article><article className="esc-refund"><h3>Provider · Return P3 funds</h3><p>Voluntarily return the held amount to the client before a dispute.</p><button className="esc-button" disabled={d.role!=='provider'||opened||refunded} onClick={()=>ask('Voluntarily return 4,500.00 USDC to the client')}>Return funds to client</button></article><article className="esc-refund"><h3>Provider · Claim P2 payment</h3><p>Unlocks Dec 24, 2026, 18:30 UTC, 14 days after proof. A transaction is required.</p><button className="esc-button" disabled={!canClaim(p2,d.role,now)||d.released} onClick={()=>ask('Claim 3,500.00 USDC for the provider')}>Claim payment</button></article><Rules/></section></div>{confirm && <section className="esc-panel esc-confirm" role="region" aria-label="Confirm money action"><h2>{confirm}?</h2><p>This affects the held funds. Review the amount and recipient before confirming. This preview sends no transaction.</p>{confirm.includes('split') && <p>Provider {money(amount)} · Client {money(4500000000n-amount)} · Total 4,500.00 USDC.</p>}<div className="esc-actions"><button className="esc-button" onClick={()=>setConfirm('')}>Keep reviewing</button><button className="esc-button primary" onClick={()=>{if(confirm.startsWith('Open'))setOpened(true);if(confirm.startsWith('Resolve'))setResolved(true);if(confirm.startsWith('Return')||confirm.startsWith('Voluntarily'))setRefunded(true);if(confirm.startsWith('Claim'))d.setReleased(true);onNotice(`${confirm} previewed.`);setConfirm('');}}>Confirm · preview</button></div></section>}</>;
}

function Activity() {
  const d=useDemo();
  const [filter,setFilter]=useState('All');
  const events=sample.escrow.audit_timeline.filter(e=>filter==='All'||(filter==='Money'&&/Funded|Released|Refunded|Resolved/.test(e.event))||(filter==='Proof'&&e.event.includes('Proof'))||(filter==='Changes'&&e.event.includes('ChangeOrder'))||(filter==='Disputes'&&e.event.includes('Dispute')));
  function download(){const blob=new Blob([JSON.stringify(events,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='zilla-escrow-fictional-events.json';link.click();URL.revokeObjectURL(url);}
  return <><Title eyebrow="10 · Audit timeline" description="In the integrated app, this list is rebuilt from onchain events. Nobody can edit those events.">Every step.<br/>A shared record.</Title><MoneySummary totals={d.moneyTotals}/><p className="esc-notice">This list uses fictional fixtures, not a live chain index. All transaction links below are placeholders. Local UI previews do not create onchain events.</p><div className="esc-section-head"><div className="esc-tabs" aria-label="Filter events">{['All','Money','Proof','Changes','Disputes'].map(s=><button key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{s}</button>)}</div><button className="esc-button" onClick={download}>Export fixture JSON ↓</button></div>{events.length ? <ol className="esc-audit">{events.map(e=><AuditRow key={e.tx_hash} event={e}/>)}</ol> : <section className="esc-panel"><h2>No {filter.toLowerCase()} events in this fixture.</h2><p>See the separate dispute and resolution fixtures under Disputes & refunds.</p><Link href="/dispute" className="esc-text-link">View dispute fixtures →</Link></section>}</>;
}

function Scope() {return <section className="esc-panel"><p className="esc-eyebrow">Scope of work · v2</p><h2>{sample.scope.title}</h2><p>{sample.scope.summary_md}</p><dl className="esc-compare"><div><dt>Prepared for</dt><dd>{sample.scope.prepared_for}</dd></div><div><dt>Prepared by</dt><dd>{sample.scope.prepared_by}</dd></div></dl><div className="esc-two-col"><div><p className="esc-label">Signed baseline · v1 · frozen</p><HashValue value={a.baseline_hash}/><p>{sample.scope.signed_baseline.accepted_by_name} · {date(a.accepted_at)}</p><p>End {date(sample.scope.signed_baseline.planned_end_date)} · {money(10000000000n)}</p></div><div><p className="esc-label">Current scope · v2</p><HashValue value={a.scope_hash}/><p>End {date(sample.scope.computed_project_end)} · {money(11800000000n)}</p><code>{a.scope_uri}</code></div></div><ScopeRows milestones={sample.escrow.milestones}/>{sample.scope.phases.map(p=><section key={p.id} className="esc-scope-phase"><h3>{p.code} · {p.title}</h3><ul>{p.scope_items.map(x=><li key={x}>{x}</li>)}</ul><p className="esc-label">Acceptance criteria</p><ul>{p.acceptance_criteria.map(x=><li key={x}>{x}</li>)}</ul></section>)}</section>;}

function SystemStates() {
  const [state,setState]=useState('empty');const [code,setCode]=useState('UserRejected');
  const pending:TxStep[]=states.pending_tx.steps.map(s=>({id:s.step,label:s.label,status:s.status==='confirmed'?'Confirmed':'Pending',txHash:s.tx_hash}));
  return <><Title eyebrow="11 · System states" description="Review empty, loading, pending, error and read-only behavior at desktop or 390px.">Every state.<br/>A clear next step.</Title><div className="esc-tabs">{['empty','connected empty','loading','pending','error','read-only','status chips'].map(x=><button key={x} aria-pressed={state===x} onClick={()=>setState(x)}>{x}</button>)}</div>{state==='empty'&&<EmptyState/>}{state==='connected empty'&&<EmptyState connected/>}{state==='loading'&&<Skeletons/>}{state==='pending'&&<><div className="esc-toast" role="status">Waiting for Arbitrum Sepolia · P4 funding. Placeholder receipt <HashValue value={states.pending_tx.steps[1].tx_hash} kind="tx"/></div><section className="esc-panel"><h2>Funding P4 · pending fixture</h2><TxStepper steps={fromLegacyDemoSteps(pending)}/><p>You can keep reviewing the agreement. Wait for the receipt before retrying.</p><Link href="/agreement" className="esc-button">Back to agreement</Link></section></>}{state==='error'&&<><label className="esc-state-picker">Error<select value={code} onChange={e=>setCode(e.target.value)}>{Object.keys(errors).map(x=><option key={x}>{x}</option>)}</select></label><ErrorState code={code} outcome={code==='RPC'?'Status unknown. Check the receipt before retrying.':'Nothing was sent in this error preview.'} onRetry={()=>setState('empty')}/></>}{state==='read-only'&&<><p className="esc-notice">Read-only viewer. This wallet is not a party to this agreement. No money actions are available.</p><MoneySummary totals={designTotals(sample.escrow.totals)}/><MilestoneCard milestone={sample.escrow.milestones[1]} phase={sample.scope.phases[1]} role="viewer"/></>}{state==='status chips'&&<section className="esc-panel"><h2>Status grammar</h2><div className="esc-chip-gallery">{['Pending','Funded','Submitted','Released','Refunded','Disputed','Resolved','Proposed','Active','Cancelled','Approved','Declined','Withdrawn','Stale','Waiting for wallet','In progress','Confirmed','Failed'].map(s=><StatusChip key={s} status={s}/>)}</div></section>}</>;
}
