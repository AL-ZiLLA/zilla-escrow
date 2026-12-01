import sample from '../../data/escrow/sample-agreement.json';
import states from '../../data/escrow/sample-states.json';
export type Sample = typeof sample;
export type SampleSnapshot = typeof states.snapshots[number];
export type Phase = Sample['agreement']['milestones'][number];
export type Role = 'client' | 'provider' | 'agent' | 'arbiter' | 'viewer';
export type Theme = 'dark' | 'light';
export type Hex = `0x${string}`;
export type MilestoneStatus = 'Pending' | 'Funded' | 'Submitted' | 'Released' | 'Refunded' | 'Disputed' | 'Resolved';
export type PartyAddresses = Record<'client'|'provider'|'agent'|'arbiter', Hex | null>;
import { defaultChain, explorerTx } from '@/lib/chains/config';

type ChainId = number;

export type Receipt = { hash: Hex; chainId: ChainId; blockNumber: bigint; status: 'success' };
export type TxState =
  | { status: 'idle' }
  | { status: 'waiting' }
  | { status: 'pending'; hash: Hex; account: Hex; chainId: ChainId }
  | { status: 'confirmed'; receipt: Receipt }
  | { status: 'failed'; message: string; hash?: Hex }
  | { status: 'unknown'; hash?: Hex };
export type Totals = { contractTotal: bigint; held: bigint; released: bigint; returned: bigint; stillToFund: bigint; noLongerPayable: bigint };
export type MilestoneView = { index: number; title: string; status: MilestoneStatus; amount: bigint; funded: bigint; proofHash: Hex|null; dueAt: bigint; submittedAt: bigint|null; paid: bigint; returned: bigint };
export function getChainId(): ChainId {
  return defaultChain().chainId;
}

export function getUsdcAddress() {
  return defaultChain().usdc.address;
}

export function getEscrowAddress() {
  return defaultChain().escrow.address;
}
export const terminal = (m: MilestoneView) => ['Released','Refunded','Resolved'].includes(m.status);
export function detectRoles(address: Hex|null, parties: PartyAddresses): Role[] {
  if (!address) return ['viewer'];
  const matches = (['client','provider','agent','arbiter'] as const).filter(r => parties[r]?.toLowerCase() === address.toLowerCase());
  return matches.length ? matches : ['viewer'];
}
export function permissions(m: MilestoneView, roles: readonly Role[], nowSeconds: bigint) {
  const is = (role: Role) => roles.includes(role);
  const fully = m.funded === m.amount;
  const hasProof = m.proofHash !== null && !/^0x0+$/.test(m.proofHash);
  return {
    fund: is('client') && ['Pending','Funded','Submitted'].includes(m.status) && m.amount > m.funded,
    postProof: (is('provider')||is('agent')) && ['Funded','Submitted','Disputed'].includes(m.status) && fully,
    release: is('client') && m.status === 'Submitted' && fully,
    dispute: (is('client')||is('provider')) && ['Funded','Submitted'].includes(m.status),
    resolve: is('arbiter') && m.status === 'Disputed',
    refund: is('client') && ['Pending','Funded'].includes(m.status) && !hasProof && m.funded > 0n && nowSeconds > m.dueAt+7n*86400n,
    claim: is('provider') && m.status === 'Submitted' && fully && m.submittedAt !== null && nowSeconds >= m.submittedAt+14n*86400n,
    returnFunds: is('provider') && ['Pending','Funded','Submitted'].includes(m.status) && m.funded > 0n,
    timeout: false as const, // Deliberately unbound. Do not infer an allocation from a hash.
  };
}
export function totals(milestones: readonly MilestoneView[]): Totals {
  const result: Totals = {contractTotal:0n,held:0n,released:0n,returned:0n,stillToFund:0n,noLongerPayable:0n};
  for (const m of milestones) {
    if (m.funded > m.amount || m.paid < 0n || m.returned < 0n) throw new Error('Inconsistent milestone accounting');
    result.contractTotal += m.amount;
    result.released += m.paid;
    result.returned += m.returned;
    if (terminal(m)) result.noLongerPayable += m.amount-m.paid-m.returned;
    else { result.held += m.funded; result.stillToFund += m.amount-m.funded; }
  }
  if (Object.values(result).some(n=>n<0n)) throw new Error('Negative totals');
  if (result.contractTotal !== result.held+result.released+result.returned+result.stillToFund+result.noLongerPayable) throw new Error('Totals do not reconcile');
  return result;
}
// Demo prices are whole cents. Fail visibly rather than silently truncate sub-cent amounts.
export function money(amount: bigint): string {
  if (amount < 0n || amount % 10000n !== 0n) throw new Error('This two-decimal demo view requires whole-cent amounts');
  return `${(amount/1000000n).toLocaleString('en-US')}.${((amount%1000000n)/10000n).toString().padStart(2,'0')} USDC`;
}
export const short = (value:string) => value.length>20 ? `${value.slice(0,8)}…${value.slice(-6)}` : value;
export const txURL = (hash: Hex) => explorerTx(getChainId(), hash);
