/**
 * Minimal IERC721 read surface used by ERC-8004 identity registries.
 * @see https://eips.ethereum.org/EIPS/eip-8004
 * @see https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md (owner lookup via standard NFT ownership)
 */
export const identityRegistryOwnerOfAbi = [
  {
    type: 'function',
    name: 'ownerOf',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ type: 'address' }],
    stateMutability: 'view',
  },
] as const;