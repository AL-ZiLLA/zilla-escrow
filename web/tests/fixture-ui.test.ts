import test from 'node:test';
import assert from 'node:assert/strict';
import { partyAddresses } from '../src/lib/escrow/fixture-ui';

test('design fixture party addresses do not use October mock-run wallets', () => {
  const p = partyAddresses();
  assert.equal(p.client, null);
  assert.equal(p.provider, null);
  assert.equal(p.agent, null);
  assert.equal(p.arbiter, null);
});