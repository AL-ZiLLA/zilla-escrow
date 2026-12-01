import type { Address } from 'viem';
import type { AgentProfile } from './types';

const FIXTURE_ADDRESS = '0x00000000000000000000000000000000bEEFcafe' as Address;

/**
 * UI / screenshot fixture only — not operator-live. Enable with NEXT_PUBLIC_TRUST_CHIPS_FIXTURE=1
 * at build time for GroKy captures; never set in production operator config.
 */
export function resolveTrustScreenshotFixture(): AgentProfile | null {
  if (process.env.NEXT_PUBLIC_TRUST_CHIPS_FIXTURE !== '1') return null;
  return {
    address: FIXTURE_ADDRESS,
    kind: 'circle-wallet',
    erc8004AgentId: 424242n,
    gasStationVerified: false,
  };
}

export function trustScreenshotFixtureActive(): boolean {
  return process.env.NEXT_PUBLIC_TRUST_CHIPS_FIXTURE === '1';
}

export function trustScreenshotFixtureAddress(): Address {
  return FIXTURE_ADDRESS;
}

export const TRUST_SCREENSHOT_BANNER =
  'UI screenshot fixture only — not a live Circle wallet or ERC-8004 registration.';