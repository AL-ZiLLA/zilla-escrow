/** On-chain MilestoneStatus.Pending */
const MILESTONE_PENDING = 0;
/** On-chain MilestoneStatus.Funded (may still accept top-up before full) */
const MILESTONE_FUNDED = 1;
/** On-chain MilestoneStatus.Submitted (partial top-up path in contract) */
const MILESTONE_SUBMITTED = 2;

export type OnChainMilestoneSlice = {
  amount: bigint;
  funded: bigint;
  status: number;
};

/**
 * Index to pass to fundMilestone for the next fundable milestone, or null if none.
 */
export function fundMilestoneIndexForAgreement(milestones: readonly OnChainMilestoneSlice[]): bigint | null {
  for (let i = 0; i < milestones.length; i++) {
    const m = milestones[i]!;
    const canFundStatus =
      m.status === MILESTONE_PENDING ||
      m.status === MILESTONE_FUNDED ||
      m.status === MILESTONE_SUBMITTED;
    if (!canFundStatus) continue;
    if (m.funded >= m.amount) continue;
    return BigInt(i);
  }
  return null;
}