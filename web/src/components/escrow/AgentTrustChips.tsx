'use client';

import type { Address } from 'viem';
import { useEffect, useState } from 'react';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { circleWalletChipVisible, erc8004ChipEligible, identityExplorerUrl } from '@/lib/chains/agent-trust';
import { identityRegistryOwnerOfAbi } from '@/lib/erc8004/identity-abi';

type Props = {
  agentAddress: Address | null;
  agentIdentityId?: bigint | null;
};

/**
 * Read-only trust chips for Circle Wallets + ERC-8004. Renders nothing unless chain config
 * and an on-chain registry read agree (no user-facing errors on mismatch).
 */
export function AgentTrustChips({ agentAddress, agentIdentityId }: Props) {
  const { appChain: chain, publicClient } = useWallet();
  const [registryOwner, setRegistryOwner] = useState<Address | null>(null);

  const showCircle = circleWalletChipVisible(chain, agentAddress);
  const showErc8004Base = erc8004ChipEligible(chain, agentAddress, agentIdentityId ?? null);

  useEffect(() => {
    let cancelled = false;
    if (!showErc8004Base || !publicClient || !chain.erc8004?.identity || !agentIdentityId) return;
    void publicClient
      .readContract({
        address: chain.erc8004.identity,
        abi: identityRegistryOwnerOfAbi,
        functionName: 'ownerOf',
        args: [agentIdentityId],
      })
      .then((owner) => {
        if (!cancelled) setRegistryOwner(owner as Address);
      })
      .catch(() => {
        if (!cancelled) setRegistryOwner(null);
      });
    return () => {
      cancelled = true;
    };
  }, [showErc8004Base, publicClient, chain.erc8004?.identity, agentIdentityId]);

  const showErc8004 =
    showErc8004Base &&
    registryOwner !== null &&
    agentAddress !== null &&
    registryOwner.toLowerCase() === agentAddress.toLowerCase();

  if (!showCircle && !showErc8004) return null;

  const idLink =
    showErc8004 && agentIdentityId
      ? identityExplorerUrl(chain, agentIdentityId)
      : null;

  return (
    <div className="esc-chip-row" role="list" aria-label="Agent trust signals">
      {showCircle ? (
        <span className="esc-chip" role="listitem">
          Circle Wallet
        </span>
      ) : null}
      {showErc8004 && agentIdentityId && idLink ? (
        <a className="esc-chip esc-chip-link" role="listitem" href={idLink} target="_blank" rel="noreferrer">
          ERC-8004 agent #{agentIdentityId.toString()}
        </a>
      ) : null}
    </div>
  );
}