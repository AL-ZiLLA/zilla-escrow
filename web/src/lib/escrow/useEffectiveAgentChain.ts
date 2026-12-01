'use client';

import { useMemo } from 'react';
import { useWallet } from './WalletProvider';
import { resolveTrustScreenshotFixture } from '@/lib/chains/trust-screenshot-fixture';
import type { ChainConfig } from '@/lib/chains/types';

/** Chain config used for trust chips (merges screenshot fixture profile when enabled). */
export function useEffectiveAgentChain(): { chain: ChainConfig; screenshotFixture: boolean } {
  const { appChain } = useWallet();
  return useMemo(() => {
    const fixture = resolveTrustScreenshotFixture();
    if (!fixture) return { chain: appChain, screenshotFixture: false };
    return {
      chain: { ...appChain, agentProfile: fixture },
      screenshotFixture: true,
    };
  }, [appChain]);
}