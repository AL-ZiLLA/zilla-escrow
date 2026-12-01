'use client';

import { useEffect, useState } from 'react';
import { useWallet } from './WalletProvider';
import {
  agentIdentityIdFromConfig,
  fetchAgentIdentityIdFromChain,
  mergeAgentIdentityId,
} from '@/lib/chains/agent-identity';

/**
 * Resolves agent identity id from chain config (`agentProfile.erc8004AgentId`)
 * and the latest on-chain AgentSet for the prepared agreement.
 */
export function useAgentIdentityId(): bigint | null {
  const { appChain, publicClient } = useWallet();
  const [fromChain, setFromChain] = useState<bigint | null>(null);
  const configId = agentIdentityIdFromConfig(appChain);
  const agreementId = appChain.preparedAgreementId;

  useEffect(() => {
    let cancelled = false;
    if (!publicClient || agreementId === null) return;
    void fetchAgentIdentityIdFromChain(publicClient, appChain, agreementId)
      .then((id) => {
        if (!cancelled) setFromChain(id);
      })
      .catch(() => {
        if (!cancelled) setFromChain(null);
      });
    return () => {
      cancelled = true;
    };
  }, [publicClient, appChain, agreementId]);

  return mergeAgentIdentityId(configId, fromChain);
}