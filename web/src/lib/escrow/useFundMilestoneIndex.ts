'use client';

import type { Address } from 'viem';
import { useEffect, useState } from 'react';
import type { EscrowPublicClient } from '@/lib/escrow/onchain';
import { fundMilestoneIndexForAgreement } from '@/lib/escrow/fund-milestone-index';
import { readAgreementMilestones } from '@/lib/escrow/onchain';

export type FundMilestoneIndexState = {
  loading: boolean;
  index: bigint | null;
  noFundable: boolean;
  error: string;
};

const idle: FundMilestoneIndexState = {
  loading: false,
  index: null,
  noFundable: false,
  error: '',
};

export function useFundMilestoneIndex(
  publicClient: EscrowPublicClient | undefined,
  escrowAddress: Address | undefined,
  agreementId: bigint | null,
): FundMilestoneIndexState {
  const cacheKey =
    publicClient && escrowAddress && agreementId !== null ? `${agreementId}:${escrowAddress}` : null;

  const [result, setResult] = useState<{ key: string | null } & FundMilestoneIndexState>({
    key: null,
    ...idle,
  });

  useEffect(() => {
    if (!cacheKey || !publicClient || !escrowAddress || agreementId === null) return;
    let cancelled = false;
    void readAgreementMilestones(publicClient, escrowAddress, agreementId)
      .then((list) => {
        if (cancelled) return;
        const index = fundMilestoneIndexForAgreement(list);
        setResult({
          key: cacheKey,
          loading: false,
          index,
          noFundable: index === null,
          error: '',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setResult({
          key: cacheKey,
          loading: false,
          index: null,
          noFundable: false,
          error: 'Could not read milestones from chain. Refresh and try again.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [cacheKey, publicClient, escrowAddress, agreementId]);

  if (!cacheKey) return idle;
  if (result.key !== cacheKey) {
    return { loading: true, index: null, noFundable: false, error: '' };
  }
  return {
    loading: result.loading,
    index: result.index,
    noFundable: result.noFundable,
    error: result.error,
  };
}