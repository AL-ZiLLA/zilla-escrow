'use client';

import type { Address } from 'viem';
import { partyAddresses } from '@/lib/escrow/fixture-ui';
import {
  trustScreenshotFixtureActive,
  trustScreenshotFixtureAddress,
} from '@/lib/chains/trust-screenshot-fixture';

/** Fixture agent address for UI; screenshot fixture uses a labeled fictional wallet. */
export function useFixtureAgentAddress(): Address | null {
  const parties = partyAddresses();
  if (parties.agent) return parties.agent;
  if (trustScreenshotFixtureActive()) return trustScreenshotFixtureAddress();
  return null;
}