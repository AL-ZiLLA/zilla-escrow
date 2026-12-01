import test from 'node:test';
import assert from 'node:assert/strict';
import type { Address } from 'viem';
import { resolveErc8004ChipAfterOwnerRead } from '../src/lib/chains/agent-identity';

const agent = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as Address;
const other = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' as Address;

test('ERC-8004 chip: owner match renders', () => {
  assert.equal(
    resolveErc8004ChipAfterOwnerRead({
      showErc8004Base: true,
      registryOwner: agent,
      agentAddress: agent,
      trustFixtureSkipRegistry: false,
    }),
    true,
  );
});

test('ERC-8004 chip: ownerOf mismatch hides', () => {
  assert.equal(
    resolveErc8004ChipAfterOwnerRead({
      showErc8004Base: true,
      registryOwner: other,
      agentAddress: agent,
      trustFixtureSkipRegistry: false,
    }),
    false,
  );
});

test('ERC-8004 chip: read failure hides', () => {
  assert.equal(
    resolveErc8004ChipAfterOwnerRead({
      showErc8004Base: true,
      registryOwner: null,
      agentAddress: agent,
      trustFixtureSkipRegistry: false,
    }),
    false,
  );
});

test('ERC-8004 chip: screenshot fixture skips registry read', () => {
  assert.equal(
    resolveErc8004ChipAfterOwnerRead({
      showErc8004Base: true,
      registryOwner: null,
      agentAddress: agent,
      trustFixtureSkipRegistry: true,
    }),
    true,
  );
});