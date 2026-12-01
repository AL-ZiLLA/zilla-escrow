/**
 * Gated Circle product claims — shared by T23 check and unit tests (spec B + step 11).
 */
import { readFileSync } from 'node:fs';

export const ALWAYS_FORBIDDEN = [
  { name: 'CCTP', re: /\bCCTP\b/i },
  { name: 'Bridge Kit', re: /\bBridge\s+Kit\b/i },
  { name: 'Gateway', re: /\bGateway\b/i },
  { name: 'Paymaster', re: /\bPaymaster\b/i },
  { name: 'Arc mainnet chain id 5042', re: /(?<![0-9])5042(?![0-9])/ },
];

export const GATED_CLAIMS = [
  { name: 'Circle Wallet', re: /\bCircle\s+Wallet/i, needs: 'agentProfile' },
  { name: 'ERC-8004', re: /\bERC-8004\b/i, needs: 'agentProfile' },
  { name: 'Gas Station', re: /\bGas\s+Station\b/i, needs: 'gasStationVerified' },
  { name: 'AgentSpendPolicy', re: /\bAgentSpendPolicy\b/i, needs: 'spendPolicy' },
  { name: 'spend limit', re: /\bspend\s+limit/i, needs: 'spendPolicy' },
];

/** Implementation files that may contain gated labels but only render when config allows. */
export const GATED_LABEL_ALLOWLIST = [
  'src/components/escrow/AgentTrustChips.tsx',
  'src/lib/chains/agent-trust.ts',
  'src/lib/chains/agent-identity.ts',
  'src/lib/chains/trust-screenshot-fixture.ts',
  'src/lib/escrow/useAgentSetBinding.ts',
  'src/lib/erc8004/',
  'tests/agent-chips.test.ts',
  'tests/agent-scripts.test.ts',
  'tests/circle-claims-policy.test.ts',
  'tests/agent-identity-binding.test.ts',
  'scripts/agent/',
  'scripts/lib/circle-claims-policy.mjs',
  'scripts/check-forbidden-network.mjs',
  'agent-card/',
];

export function parseChainConfigFlags(configText) {
  const hasAgentProfile = /agentProfile\s*:\s*\{/.test(configText);
  const hasGasStationVerified = /gasStationVerified\s*:\s*true/.test(configText);
  const hasSpendPolicy = /spendPolicy\s*:\s*\{/.test(configText);
  return { hasAgentProfile, hasGasStationVerified, hasSpendPolicy };
}

/** ADR-ZE-4 prose may name Arc mainnet (5042) only when negation scopes that clause (not another sentence). */
export function lineAllowsArcMainnet5042(rel, line) {
  const norm = rel.replaceAll('\\', '/');
  if (!norm.endsWith('.md')) return false;
  return (
    /(?:\bno\b|\bnot\b|\bnever\b|\bexcluding\b)[^.!?]{0,160}Arc mainnet \(5042\)/i.test(line) ||
    /Arc mainnet \(5042\)[^.!?]{0,48}\b(?:no\b|not\b|never\b|disabled\b|forbidden\b|unsupported\b)/i.test(line)
  );
}

export function alwaysForbiddenViolationForLine(rel, line) {
  for (const rule of ALWAYS_FORBIDDEN) {
    if (rule.name.includes('5042') && lineAllowsArcMainnet5042(rel, line)) continue;
    rule.re.lastIndex = 0;
    if (rule.re.test(line)) return rule.name;
  }
  return null;
}

export function violationForLine(text, rel, flags) {
  const always = alwaysForbiddenViolationForLine(rel, text);
  if (always) return `${rel}: forbidden ${always}`;
  if (GATED_LABEL_ALLOWLIST.some((p) => rel.endsWith(p) || rel.includes(p))) return null;
  for (const rule of GATED_CLAIMS) {
    rule.re.lastIndex = 0;
    if (!rule.re.test(text)) continue;
    if (rule.needs === 'agentProfile' && !flags.hasAgentProfile) {
      return `${rel}: ${rule.name} claim without agentProfile in chain config`;
    }
    if (rule.needs === 'gasStationVerified' && !flags.hasGasStationVerified) {
      return `${rel}: Gas Station claim without gasStationVerified in chain config`;
    }
    if (rule.needs === 'spendPolicy' && !flags.hasSpendPolicy) {
      return `${rel}: ${rule.name} claim without spendPolicy in chain config`;
    }
  }
  return null;
}

export function loadConfigText(configPath) {
  return readFileSync(configPath, 'utf8');
}