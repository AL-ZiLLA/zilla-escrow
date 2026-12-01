'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  DEFAULT_SNAPSHOT_ID,
  buildLegacyMilestones,
  legacyTotalsFromSnapshot,
  moneyTotals,
} from '@/lib/escrow/fixture-ui';
import type { Role } from '@/lib/escrow/design-model';

const Context = createContext<{
  role: Role;
  setRole: (role: Role) => void;
  releaseP2: boolean;
  setReleaseP2: (value: boolean) => void;
  fundP3: boolean;
  setFundP3: (value: boolean) => void;
} | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>('viewer');
  const [releaseP2, setReleaseP2] = useState(false);
  const [fundP3, setFundP3] = useState(false);
  return (
    <Context
      value={{
        role,
        setRole,
        releaseP2,
        setReleaseP2,
        fundP3,
        setFundP3,
      }}
    >
      {children}
    </Context>
  );
}

export function useFixtureDemo() {
  const context = useContext(Context);
  if (!context) throw new Error('DemoProvider is required');
  const patch = { releaseP2: context.releaseP2, fundP3: context.fundP3 };
  const milestones = buildLegacyMilestones(DEFAULT_SNAPSHOT_ID, patch);
  const totals = legacyTotalsFromSnapshot(DEFAULT_SNAPSHOT_ID, patch);
  return {
    ...context,
    snapshotId: DEFAULT_SNAPSHOT_ID,
    milestones,
    totals,
    moneyTotals: moneyTotals(DEFAULT_SNAPSHOT_ID, patch),
    released: context.releaseP2,
    setReleased: context.setReleaseP2,
    funded: context.fundP3,
    setFunded: context.setFundP3,
  };
}

/** @deprecated Preview role state; prefer useFixtureDemo for agreement data. */
export function useDemo() {
  return useFixtureDemo();
}