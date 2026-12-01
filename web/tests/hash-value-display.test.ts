import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveHashValueDisplay } from '../src/lib/escrow/hash-value-display';

const ARC = 5042002;
const SAMPLE_TX = '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef';

test('fixture tx not in recorded run is sample without link', () => {
  const d = resolveHashValueDisplay({ value: SAMPLE_TX, kind: 'tx', source: 'fixture' });
  assert.equal(d.sample, true);
  assert.equal(d.linkable, false);
  assert.equal(d.href, null);
});

test('chain-read tx links to Arc Testnet explorer', () => {
  const d = resolveHashValueDisplay({
    value: '0x9c4d4f8373e2c2e2f8f3b1c4d5e6f70819293031929303132333435363738',
    kind: 'tx',
    source: 'chain',
    chainId: ARC,
  });
  assert.equal(d.sample, false);
  assert.equal(d.linkable, true);
  assert.match(d.href ?? '', /^https:\/\/explorer\.testnet\.arc\.io\/tx\/0x/);
  assert.equal(d.explorerLabel, 'Arc Testnet explorer');
});