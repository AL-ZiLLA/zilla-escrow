import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import {
  ALWAYS_FORBIDDEN,
  alwaysForbiddenViolationForLine,
  GATED_CLAIMS,
  lineAllowsArcMainnet5042,
  loadConfigText,
  parseChainConfigFlags,
  violationForLine,
} from '../scripts/lib/circle-claims-policy.mjs';

const configPath = join(import.meta.dirname, '../src/lib/chains/config.ts');

test('config parse: agentProfile live after operator run; Gas Station verified after Console confirm', () => {
  const text = loadConfigText(configPath);
  const flags = parseChainConfigFlags(text);
  assert.equal(flags.hasAgentProfile, true);
  assert.equal(flags.hasGasStationVerified, true);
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
  const flags = { hasAgentProfile: false, hasGasStationVerified: false, hasSpendPolicy: false };
  assert.ok(violationForLine('Shipped with Circle Wallet today', 'README.md', flags));
  assert.ok(violationForLine('ERC-8004 on Arc', 'copy.json', flags));
  assert.ok(violationForLine('Gas Station sponsors gas', 'docs/x.md', flags));
  assert.ok(violationForLine('AgentSpendPolicy on Arc', 'docs/x.md', flags));
  assert.ok(violationForLine('in-contract spend limit', 'docs/x.md', flags));
});

test('gated claims allowed with mocked config flags', () => {
  const flags = { hasAgentProfile: true, hasGasStationVerified: true, hasSpendPolicy: true };
  assert.equal(violationForLine('Circle Wallet + ERC-8004', 'README.md', flags), null);
  assert.equal(violationForLine('Gas Station verified', 'README.md', flags), null);
  assert.equal(violationForLine('AgentSpendPolicy caps', 'README.md', flags), null);
});

test('CCTP still forbidden with profile', () => {
  const flags = { hasAgentProfile: true, hasGasStationVerified: true, hasSpendPolicy: true };
  for (const rule of GATED_CLAIMS) rule.re.lastIndex = 0;
  assert.ok(violationForLine('Uses CCTP bridge', 'README.md', flags));
});

test('Bridge Kit, Gateway and Paymaster always forbidden', () => {
  const flags = { hasAgentProfile: true, hasGasStationVerified: true, hasSpendPolicy: true };
  assert.ok(violationForLine('Uses Bridge Kit for USDC', 'README.md', flags));
  assert.ok(violationForLine('Circle Gateway unified balance', 'README.md', flags));
  assert.ok(violationForLine('Paymaster sponsors gas', 'README.md', flags));
});

test('root README Circle Wallet claim fails without agentProfile', () => {
  const flags = { hasAgentProfile: false, hasGasStationVerified: false, hasSpendPolicy: false };
  assert.ok(violationForLine('Deployed Circle Wallet for the agent.', 'README.md', flags));
});

test('README Arc mainnet (5042) disclaimer is allowed', () => {
  const flags = parseChainConfigFlags(loadConfigText(configPath));
  const line = 'ADR-ZE-4: no mainnet, including Arc mainnet (5042), and no real funds.';
  assert.ok(lineAllowsArcMainnet5042('README.md', line));
  assert.equal(alwaysForbiddenViolationForLine('README.md', line), null);
  assert.equal(violationForLine(line, 'README.md', flags), null);
});

test('README positive Arc mainnet (5042) claim is forbidden', () => {
  const line = 'Arc mainnet (5042) is supported.';
  assert.equal(lineAllowsArcMainnet5042('README.md', line), false);
  assert.equal(alwaysForbiddenViolationForLine('README.md', line), 'Arc mainnet chain id 5042');
});

test('cross-sentence negation does not excuse positive Arc mainnet (5042)', () => {
  const line = 'No mainnet. Arc mainnet (5042) is supported.';
  assert.equal(lineAllowsArcMainnet5042('README.md', line), false);
  assert.equal(alwaysForbiddenViolationForLine('README.md', line), 'Arc mainnet chain id 5042');
});

test('No mainnet but Arc mainnet (5042) is supported is forbidden', () => {
  const line = 'No mainnet, but Arc mainnet (5042) is supported.';
  assert.equal(lineAllowsArcMainnet5042('README.md', line), false);
  assert.equal(alwaysForbiddenViolationForLine('README.md', line), 'Arc mainnet chain id 5042');
});

test('Arc mainnet (5042) supported with no fees is not a negation carve-out', () => {
  const line = 'Arc mainnet (5042) is supported with no fees.';
  assert.equal(lineAllowsArcMainnet5042('README.md', line), false);
  assert.equal(alwaysForbiddenViolationForLine('README.md', line), 'Arc mainnet chain id 5042');
});