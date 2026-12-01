import test from 'node:test';
import assert from 'node:assert/strict';
import { fundMilestoneIndexForAgreement } from '../src/lib/escrow/fund-milestone-index';

test('single-milestone agreement funds index 0', () => {
  const index = fundMilestoneIndexForAgreement([{ amount: 5_000_000n, funded: 0n, status: 0 }]);
  assert.equal(index, 0n);
});

test('three milestones picks first unfunded, not hard-coded 2', () => {
  const list = [
    { amount: 8_000_000n, funded: 8_000_000n, status: 5 },
    { amount: 9_000_000n, funded: 9_000_000n, status: 5 },
    { amount: 5_000_000n, funded: 0n, status: 0 },
  ];
  assert.equal(fundMilestoneIndexForAgreement(list), 2n);

  const onlyFirstOpen = [
    { amount: 1n, funded: 0n, status: 0 },
    { amount: 1n, funded: 1n, status: 1 },
    { amount: 1n, funded: 1n, status: 1 },
  ];
  assert.equal(fundMilestoneIndexForAgreement(onlyFirstOpen), 0n);
});

test('no fundable milestone returns null', () => {
  assert.equal(
    fundMilestoneIndexForAgreement([{ amount: 5_000_000n, funded: 5_000_000n, status: 5 }]),
    null,
  );
});