import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import {
  ALWAYS_FORBIDDEN,
  GATED_CLAIMS,
  loadConfigText,
  parseChainConfigFlags,
  violationForLine,
} from '../scripts/lib/circle-claims-policy.mjs';

const configPath = join(import.meta.dirname, '../src/lib/chains/config.ts');

test('config parse: agentProfile not live until operator PR', () => {
  const text = loadConfigText(configPath);
  const flags = parseChainConfigFlags(text);
  assert.equal(flags.hasAgentProfile, false);
  assert.equal(flags.hasGasStationVerified, false);
});

test('always forbidden self-test', () => {
  for (const rule of ALWAYS_FORBIDDEN) {
    if (rule.name.includes('5042')) {
      assert.ok(rule.re.test('5042'));
      assert.ok(!rule.re.test('5042002'));
      rule.re.lastIndex = 0;
    }
  }
});

test('gated claims fail without config', () => {
  const flags = { hasAgentProfile: false, hasGasStationVerified: false };
  assert.ok(violationForLine('Shipped with Circle Wallet today', 'README.md', flags));
  assert.ok(violationForLine('ERC-8004 on Arc', 'copy.json', flags));
  assert.ok(violationForLine('Gas Station sponsors gas', 'docs/x.md', flags));
});

test('gated claims allowed with mocked config flags', () => {
  const flags = { hasAgentProfile: true, hasGasStationVerified: true };
  assert.equal(violationForLine('Circle Wallet + ERC-8004', 'README.md', flags), null);
  assert.equal(violationForLine('Gas Station verified', 'README.md', flags), null);
});

test('CCTP still forbidden with profile', () => {
  const flags = { hasAgentProfile: true, hasGasStationVerified: true };
  for (const rule of GATED_CLAIMS) rule.re.lastIndex = 0;
  assert.ok(violationForLine('Uses CCTP bridge', 'README.md', flags));
});