#!/usr/bin/env tsx
/**
 * Spender calls AgentSpendPolicy.spend via Circle SCA (Arc Testnet). Demo recipient only; not escrow release.
 */
import { getAddress, type Address, type Hex, keccak256, toHex } from 'viem';
import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import { assertArcTestnetChainId, assertArcTestnetCircleCode, ARC_TESTNET_CHAIN_ID } from './lib/chain-guard';
import { readCircleEnv } from './lib/credentials';
import { ARC_EXPLORER } from './lib/constants';
import { encodeSpend, SPEND_ABI_SIGNATURE } from './lib/spend-calldata';

const BLOCKCHAIN = 'ARC-TESTNET';

function argValue(flag: string): string | undefined {
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  if (i >= 0) return process.argv[i + 1];
  return undefined;
}

function parseArgs() {
  const dryRun = process.argv.includes('--dry-run');
  const policy = argValue('--policy');
  const to = argValue('--to');
  const amount = argValue('--amount');
  const refText = argValue('--ref') ?? 'zilla-demo-evidence';
  if (!policy || !to || !amount) {
    throw new Error(
      'Usage: agent-spend.ts --policy <address> --to <recipient> --amount <6-dec-units> [--ref <string>] [--dry-run]',
    );
  }
  const ref = keccak256(toHex(refText)) as Hex;
  return {
    dryRun,
    policy: getAddress(policy) as Address,
    to: getAddress(to) as Address,
    amount: BigInt(amount),
    ref,
    refText,
  };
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
  const { dryRun, policy, to, amount, ref, refText } = parseArgs();
  assertArcTestnetCircleCode(BLOCKCHAIN);
  assertArcTestnetChainId(ARC_TESTNET_CHAIN_ID);

  const calldata = encodeSpend(to, amount, ref);

  if (dryRun) {
    console.log('dry-run: AgentSpendPolicy.spend');
    console.log('target:', policy);
    console.log('chainId:', ARC_TESTNET_CHAIN_ID);
    console.log('blockchain:', BLOCKCHAIN);
    console.log('to (demo recipient):', to);
    console.log('amount (6-dec ERC-20 units):', amount.toString());
    console.log('ref:', refText);
    console.log('calldata:', calldata);
    console.log('abiFunctionSignature:', SPEND_ABI_SIGNATURE);
    return;
  }

  const env = readCircleEnv(true);
  const circle = initiateDeveloperControlledWalletsClient({
    apiKey: env.apiKey,
    entitySecret: env.entitySecret,
  });

  const tx = await circle.createContractExecutionTransaction({
    walletId: env.agentWalletId!,
    contractAddress: policy,
    abiFunctionSignature: SPEND_ABI_SIGNATURE,
    abiParameters: [to, amount.toString(), ref],
    fee: { type: 'level', config: { feeLevel: 'MEDIUM' } },
  });

  const txId = tx.data?.id;
  if (!txId) throw new Error('Circle createContractExecutionTransaction returned no id');
  const txHash = await waitTx(circle, txId);
  console.log('txHash:', txHash);
  console.log('explorer:', `${ARC_EXPLORER}/tx/${txHash}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});