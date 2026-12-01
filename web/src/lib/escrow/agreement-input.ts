import { keccak256, stringToBytes, type Address, type Hex } from 'viem';
import type { ChainConfig } from '@/lib/chains/types';
import type { AgreementDraft } from '@/components/escrow/CreateAgreementForm';
import { units } from '@/lib/escrow/model';

function phaseRef(label: string): Hex {
  return keccak256(stringToBytes(label));
}

export function buildCreateInput(draft: AgreementDraft, scopeHash: Hex, chain: ChainConfig) {
  return {
    client: draft.client as Address,
    provider: draft.provider as Address,
    agent: draft.agent as Address,
    arbiter: draft.arbiter as Address,
    token: chain.usdc.address,
    scopeHash,
    scopeURI: '/agreement/scope.json',
    milestones: draft.rows.map((row) => ({
      amount: units(row.amount),
      dueDate: BigInt(Math.floor(Date.parse(row.due) / 1000)),
      phaseRef: phaseRef(row.phase),
    })),
  };
}