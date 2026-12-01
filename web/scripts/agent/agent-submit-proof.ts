#!/usr/bin/env tsx
/**
 * Submit milestone proof via Circle contract execution (Arc Testnet SCA agent wallet).
 */
import { readFileSync } from 'node:fs';
import { createPublicClient, http, type Address, type Hex } from 'viem';
import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import { hashDocument } from '../../src/lib/canonical';
import { assertArcTestnetChainId, assertArcTestnetCircleCode, ARC_TESTNET_CHAIN_ID } from './lib/chain-guard';
import { readCircleEnv } from './lib/credentials';
import { encodeSubmitProof } from './lib/calldata';
import { ARC_EXPLORER, ARC_USDC_ERC20, ARC_V4_ESCROW } from './lib/constants';

const BLOCKCHAIN = 'ARC-TESTNET';
const RPC = process.env.NEXT_PUBLIC_RPC_ARC_TESTNET ?? 'https://rpc.testnet.arc.io';

function argValue(flag: string): string | undefined {
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  if (i >= 0) return process.argv[i + 1];
  return undefined;
}

function parseArgs() {
  const dryRun = process.argv.includes('--dry-run');
  const agreement = argValue('--agreement');
  const milestone = argValue('--milestone');
  const packPath = argValue('--pack');
  if (!agreement || milestone === undefined || !packPath) {
    throw new Error('Usage: agent-submit-proof.ts --agreement <id> --milestone <index> --pack <file> [--dry-run]');
  }
  return { dryRun, agreementId: BigInt(agreement), index: BigInt(milestone), packPath };
}

async function readUsdcBalance(client: ReturnType<typeof createPublicClient>, wallet: Address): Promise<bigint> {
  return client.readContract({
    address: ARC_USDC_ERC20,
    abi: [{ type: 'function', name: 'balanceOf', inputs: [{ type: 'address' }], outputs: [{ type: 'uint256' }], stateMutability: 'view' }],
    functionName: 'balanceOf',
    args: [wallet],
  });
}

async function waitTx(client: ReturnType<typeof initiateDeveloperControlledWalletsClient>, id: string): Promise<string> {
  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const { data } = await client.getTransaction({ id });
    const state = data?.transaction?.state;
    if (state === 'COMPLETE' && data?.transaction?.txHash) return data.transaction.txHash;
    if (state === 'FAILED') throw new Error('Circle transaction FAILED');
  }
  throw new Error('Timed out waiting for Circle transaction');
}

async function main() {
  const { dryRun, agreementId, index, packPath } = parseArgs();
  assertArcTestnetCircleCode(BLOCKCHAIN);
  assertArcTestnetChainId(ARC_TESTNET_CHAIN_ID);

  const pack = JSON.parse(readFileSync(packPath, 'utf8'));
  const proofHash = hashDocument(pack) as Hex;
  const proofURI = typeof pack.uri === 'string' ? pack.uri : packPath;
  const calldata = encodeSubmitProof(agreementId, index, proofHash, proofURI);

  if (dryRun) {
    console.log('dry-run: submitProof contract execution');
    console.log('target:', ARC_V4_ESCROW);
    console.log('chainId:', ARC_TESTNET_CHAIN_ID);
    console.log('blockchain:', BLOCKCHAIN);
    console.log('calldata:', calldata);
    console.log('proofHash:', proofHash);
    return;
  }

  const env = readCircleEnv(true);
  const circle = initiateDeveloperControlledWalletsClient({
    apiKey: env.apiKey,
    entitySecret: env.entitySecret,
  });

  const walletList = await circle.getWallet({ id: env.agentWalletId! });
  const wallet = walletList.data?.wallet;
  const walletAddress = wallet?.address as Address | undefined;
  if (!walletAddress) throw new Error('Could not resolve CIRCLE_AGENT_WALLET_ID to an address');

  const pub = createPublicClient({
    chain: {
      id: ARC_TESTNET_CHAIN_ID,
      name: 'Arc Testnet',
      nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
      rpcUrls: { default: { http: [RPC] } },
    },
    transport: http(RPC),
  });

  const balanceBefore = await readUsdcBalance(pub, walletAddress);

  const tx = await circle.createContractExecutionTransaction({
    walletId: env.agentWalletId!,
    contractAddress: ARC_V4_ESCROW,
    abiFunctionSignature: 'submitProof(uint256,uint256,bytes32,string)',
    abiParameters: [agreementId.toString(), index.toString(), proofHash, proofURI],
    fee: { type: 'level', config: { feeLevel: 'MEDIUM' } },
  });

  const txId = tx.data?.id;
  if (!txId) throw new Error('Circle createContractExecutionTransaction returned no id');
  const txHash = await waitTx(circle, txId);
  const balanceAfter = await readUsdcBalance(pub, walletAddress);

  console.log('txHash:', txHash);
  console.log('explorer:', `${ARC_EXPLORER}/tx/${txHash}`);
  console.log('agent USDC (6-dec ERC-20) balance before:', balanceBefore.toString());
  console.log('agent USDC (6-dec ERC-20) balance after:', balanceAfter.toString());
  console.log(
    'sponsorship: confirm in Circle Console gas-sponsored transactions view; this script does not infer sponsorship from balance alone.',
  );
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});