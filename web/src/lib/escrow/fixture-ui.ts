import agreement from '@/data/escrow/sample-agreement.json';
import states from '@/data/escrow/sample-states.json';
import { run } from '@/lib/run';
import { designTotals, type Milestone, type Phase, type Totals } from '@/lib/escrow/model';

export const FIXTURE = agreement;
export const FIXTURE_NOW = agreement.fixtureNow ?? '2026-12-10T12:00:00Z';
export const DEFAULT_SNAPSHOT_ID = 'p2-submitted';

export function snapshotById(id: string) {
  const snap = states.snapshots.find((s) => s.id === id);
  if (!snap) throw new Error(`Unknown fixture snapshot: ${id}`);
  return snap;
}

export function partyAddresses() {
  return {
    client: (agreement.agreement.client.address ?? run.roles.client) as `0x${string}`,
    provider: (agreement.agreement.provider.address ?? run.roles.provider) as `0x${string}`,
    agent: (agreement.agreement.agent.address ?? run.roles.agent) as `0x${string}`,
    arbiter: (agreement.agreement.arbiter.address ?? run.roles.arbiter) as `0x${string}`,
    roles: {
      client: agreement.agreement.client.name,
      provider: agreement.agreement.provider.name,
      agent: agreement.agreement.agent.name,
      arbiter: agreement.agreement.arbiter.name,
    },
  };
}

export function fixturePhases(): Phase[] {
  return agreement.agreement.milestones.map((m, i) => ({
    id: `ph_${i + 1}`,
    order: i + 1,
    code: m.code,
    title: m.title,
    status: 'in_progress',
    scope_items: m.deliverables,
    deliverables: m.deliverables.map((label, j) => ({
      id: `d_${i}_${j}`,
      label,
      done: i === 0,
    })),
    acceptance_criteria: m.acceptanceCriteria,
    dependencies: [],
    start_after_all: [],
    overlap_tail: [],
    notices: [],
    milestones: [],
    planned_start: '2026-11-04',
    planned_end: m.due.slice(0, 10),
  })) as unknown as Phase[];
}

const proofP2 = {
  proof_hash: run.hashes.proofP2,
  proof_uri: 'ipfs://fixture/p2-proof-pack.json',
  submitted_at: '2026-11-26T18:30:00Z',
};

export function buildLegacyMilestones(
  snapshotId: string,
  patch?: { releaseP2?: boolean; fundP3?: boolean },
): Milestone[] {
  const snap = snapshotById(snapshotId);
  return agreement.agreement.milestones.map((m, i) => {
    const row = snap.milestones.find((x) => x.index === i)!;
    let status = row.status as Milestone['status'];
    const amount = Number(row.amountBase);
    let funded = Number(row.heldBase);
    let released = Number(row.paidBase);
    if (patch?.releaseP2 && i === 1) {
      status = 'Released';
      funded = 0;
      released = amount;
    }
    if (patch?.fundP3 && i === 2) {
      status = 'Funded';
      funded = amount;
    }
    return {
      index: i,
      label: `${m.code} ${m.title}`,
      amount,
      funded,
      released,
      status,
      due: m.due,
      phase_ref: m.code,
      proof: status === 'Submitted' && i === 1 ? proofP2 : undefined,
    } as Milestone;
  });
}

export function legacyTotalsFromSnapshot(snapshotId: string, patch?: { releaseP2?: boolean; fundP3?: boolean }): Totals {
  const snap = snapshotById(snapshotId);
  const base: Totals = {
    contract_total: Number(snap.totals.contractTotalBase),
    escrow_balance: Number(snap.totals.inEscrowBase),
    released: Number(snap.totals.releasedBase),
    refunded: Number(snap.totals.returnedBase),
    unfunded: Number(snap.totals.stillToFundBase),
    units: 'USDC',
  };
  if (patch?.releaseP2) {
    return {
      ...base,
      escrow_balance: base.escrow_balance - 10_000_000,
      released: base.released + 10_000_000,
    };
  }
  if (patch?.fundP3) {
    return {
      ...base,
      escrow_balance: base.escrow_balance + 5_000_000,
      unfunded: base.unfunded - 5_000_000,
    };
  }
  return base;
}

export function moneyTotals(snapshotId: string, patch?: { releaseP2?: boolean; fundP3?: boolean }) {
  return designTotals(legacyTotalsFromSnapshot(snapshotId, patch));
}

export function sectionLabel(screen: string) {
  const map: Record<string, string> = {
    landing: 'Explainer',
    connect: 'Connect wallet',
    create: 'Create agreement',
    accept: 'Accept scope',
    agreement: 'Overview',
    milestones: 'Milestones',
    timeline: 'Timeline',
    fund: 'Fund a milestone',
    proof: 'Delivery evidence',
    release: 'Release payment',
    changes: 'Changes',
    dispute: 'Disputes and refunds',
    activity: 'Activity',
    scope: 'Signed scope',
    states: 'System states',
    recorded: 'Recorded run',
  };
  return map[screen] ?? 'Workspace';
}