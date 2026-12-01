import { encodeFunctionData, type Address, type Hex } from 'viem';
import { escrowAbi } from '../../../src/lib/abi';

/**
 * ZillaEscrow.submitProof — matches contracts/src/ZillaEscrow.sol.
 */
export function encodeSubmitProof(
  agreementId: bigint,
  index: bigint,
  proofHash: Hex,
  proofURI: string,
): Hex {
  return encodeFunctionData({
    abi: escrowAbi,
    functionName: 'submitProof',
    args: [agreementId, index, proofHash, proofURI],
  });
}

/**
 * ZillaEscrow.setAgent — optional ERC-8004 identity id per Arc tutorial binding flow.
 */
export function encodeSetAgent(agreementId: bigint, agent: Address, agentIdentityId: bigint): Hex {
  return encodeFunctionData({
    abi: escrowAbi,
    functionName: 'setAgent',
    args: [agreementId, agent, agentIdentityId],
  });
}

/**
 * IdentityRegistry.register(string) — Arc ERC-8004 tutorial abiFunctionSignature.
 * @see https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md
 */
export function encodeIdentityRegister(metadataUri: string): Hex {
  return encodeFunctionData({
    abi: [{ type: 'function', name: 'register', inputs: [{ type: 'string' }], outputs: [], stateMutability: 'nonpayable' }],
    functionName: 'register',
    args: [metadataUri],
  });
}

export const REGISTER_ABI_SIGNATURE = 'register(string)';