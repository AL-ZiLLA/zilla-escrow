'use client';

import type { Address } from 'viem';
import { useEffect, useState } from 'react';
import { useWallet } from './WalletProvider';
import {
  agentBindingFromConfig,
  fetchAgentSetFromChain,
  mergeAgentBinding,
  type AgentSetBinding,
} from '@/lib/chains/agent-identity';
import {
  trustScreenshotFixtureActive,
  trustScreenshotFixtureAddress,
} from '@/lib/chains/trust-screenshot-fixture';

/**
 * Agent from getAgreement(preparedAgreementId) plus optional config erc8004AgentId.
 * Does not query AgentSet logs from deploy block to latest (Arc RPC rejects spans >~10k blocks).
 * Screenshot builds may override via NEXT_PUBLIC_TRUST_CHIPS_FIXTURE=1 only.
 */
export function useAgentSetBinding(): { agent: Address | null; identityId: bigint | null } {
  const { appChain, publicClient } = useWallet();
  const [fromChain, setFromChain] = useState<AgentSetBinding | null>(null);
  const configBinding = agentBindingFromConfig(appChain);
  const agreementId = appChain.preparedAgreementId;

  useEffect(() => {
    let cancelled = false;
    if (!publicClient || agreementId === null) return;
    void fetchAgentSetFromChain(publicClient, appChain, agreementId)
      .then((binding) => {
        if (!cancelled) setFromChain(binding);
      })
      .catch(() => {
        if (!cancelled) setFromChain(null);
      });
    return () => {
      cancelled = true;
    };
  }, [publicClient, appChain, agreementId]);

  if (trustScreenshotFixtureActive()) {
    return {
      agent: trustScreenshotFixtureAddress(),
      identityId: 424242n,
    };
  }

  return mergeAgentBinding(configBinding, fromChain);
}

/** @deprecated use {@link useAgentSetBinding} */
export function useAgentIdentityId(): bigint | null {
  return useAgentSetBinding().identityId;
}