import { encodeFunctionData, type Address, type Hex } from 'viem';

/** AgentSpendPolicy.spend(address,uint256,bytes32) */
export function encodeSpend(to: Address, amount: bigint, ref: Hex): Hex {
  return encodeFunctionData({
    abi: [
      {
        type: 'function',
        name: 'spend',
        inputs: [
          { type: 'address', name: 'to' },
          { type: 'uint256', name: 'amount' },
          { type: 'bytes32', name: 'ref' },
        ],
        outputs: [],
        stateMutability: 'nonpayable',
      },
    ],
    functionName: 'spend',
    args: [to, amount, ref],
  });
}

export const SPEND_ABI_SIGNATURE = 'spend(address,uint256,bytes32)';