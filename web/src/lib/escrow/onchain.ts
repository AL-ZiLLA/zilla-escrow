import {
  type Address,
  type Hash,
  type Hex,
  type Log,
  type PublicClient,
  type WalletClient,
  encodeFunctionData,
  parseEventLogs,
} from 'viem';

/** Minimal public client surface used by write helpers and activity reads. */
export type EscrowPublicClient = Pick<
  PublicClient,
  'waitForTransactionReceipt' | 'getLogs' | 'getBlockNumber' | 'readContract'
>;

/** Browser wallet clients from wagmi/viem vary in typing; this is the surface we need. */
export type EscrowSigner = {
  sendTransaction: (args: {
    account: Address;
    to: Address;
    data: Hex;
    chain?: WalletClient['chain'];
  }) => Promise<Hash>;
  chain: WalletClient['chain'];
};
import { escrowAbi } from '@/lib/abi';
import type { ChainConfig } from '@/lib/chains/types';
import { getLogsInWindows } from '@/lib/escrow/log-windows';

const erc20Abi = [
  {
    type: 'function',
    name: 'approve',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'allowance',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
] as const;

export type WriteReceipt = { hash: Hash; blockNumber: bigint; status: 'success' | 'reverted' };

async function send(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  account: Address,
  to: Address,
  data: Hex,
): Promise<WriteReceipt> {
  const hash = await wallet.sendTransaction({ account, to, data, chain: wallet.chain });
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error('Transaction reverted');
  return { hash, blockNumber: receipt.blockNumber, status: 'success' };
}

export async function approveUsdc(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  amount: bigint,
): Promise<WriteReceipt> {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: 'approve',
    args: [chain.escrow.address, amount],
  });
  return send(wallet, publicClient, account, chain.usdc.address, data);
}

export async function fundMilestone(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: escrowAbi,
    functionName: 'fundMilestone',
    args: [agreementId, index],
  });
  return send(wallet, publicClient, account, chain.escrow.address, data);
}

export async function releaseMilestone(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: escrowAbi,
    functionName: 'release',
    args: [agreementId, index],
  });
  return send(wallet, publicClient, account, chain.escrow.address, data);
}

export async function submitProof(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
  proofHash: Hex,
  proofURI: string,
) {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: escrowAbi,
    functionName: 'submitProof',
    args: [agreementId, index, proofHash, proofURI],
  });
  return send(wallet, publicClient, account, chain.escrow.address, data);
}

export async function openDispute(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: escrowAbi,
    functionName: 'openDispute',
    args: [agreementId, index],
  });
  return send(wallet, publicClient, account, chain.escrow.address, data);
}

function escrowSend(
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  functionName: string,
  args: readonly unknown[],
) {
  if (!chain.escrow.address) throw new Error('Escrow address is not configured');
  const data = encodeFunctionData({
    abi: escrowAbi,
    functionName: functionName as 'fundMilestone',
    args: args as never,
  });
  return send(wallet, publicClient, account, chain.escrow.address, data);
}

export const createAgreement = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  input: unknown,
) => escrowSend(wallet, publicClient, chain, account, 'createAgreement', [input]);

export const acceptAgreement = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  scopeHash: Hex,
  expectedAgent: Address,
) => escrowSend(wallet, publicClient, chain, account, 'acceptAgreement', [agreementId, scopeHash, expectedAgent]);

export const proposeChangeOrder = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  input: unknown,
) => escrowSend(wallet, publicClient, chain, account, 'proposeChangeOrder', [agreementId, input]);

export const approveChangeOrder = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  changeOrderId: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'approveChangeOrder', [agreementId, changeOrderId]);

export const declineChangeOrder = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  changeOrderId: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'declineChangeOrder', [agreementId, changeOrderId]);

export const cancelChangeOrder = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  changeOrderId: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'cancelChangeOrder', [agreementId, changeOrderId]);

export const resolveDispute = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
  toProvider: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'resolveDispute', [agreementId, index, toProvider]);

export const claimAfterReview = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'claimAfterReview', [agreementId, index]);

export const refundExpired = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'refundExpired', [agreementId, index]);

export const refundByProvider = (
  wallet: EscrowSigner,
  publicClient: EscrowPublicClient,
  chain: ChainConfig,
  account: Address,
  agreementId: bigint,
  index: bigint,
) => escrowSend(wallet, publicClient, chain, account, 'refundByProvider', [agreementId, index]);

export type EscrowLogRead = {
  events: ReturnType<typeof parseEventLogs<typeof escrowAbi>>;
  partial: boolean;
};

export async function readEscrowLogs(
  publicClient: EscrowPublicClient,
  escrow: Address,
  fromBlock: bigint,
  agreementId?: bigint,
): Promise<EscrowLogRead> {
  const { logs, partial } = await getLogsInWindows(publicClient, {
    address: escrow,
    fromBlock,
  });
  const decoded = parseEventLogs({ abi: escrowAbi, logs: logs as Log[] });
  if (agreementId === undefined) return { events: decoded, partial };
  const events = decoded.filter((e) => {
    const args = e.args as { agreementId?: bigint };
    return args.agreementId === agreementId;
  });
  return { events, partial };
}

export async function readAgreementMilestones(
  publicClient: EscrowPublicClient,
  escrow: Address,
  agreementId: bigint,
) {
  return publicClient.readContract({
    address: escrow,
    abi: escrowAbi,
    functionName: 'getMilestones',
    args: [agreementId],
  }) as Promise<
    readonly {
      amount: bigint;
      funded: bigint;
      status: number;
    }[]
  >;
}