#!/usr/bin/env tsx
/**
 * Create a Circle developer-controlled SCA wallet on ARC-TESTNET.
 * @see https://developers.circle.com/wallets/gas-station/send-a-gasless-transaction (SCA required on EVM)
 * @see https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md
 */
import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import { assertArcTestnetCircleCode } from './lib/chain-guard';
import { readCircleEnv } from './lib/credentials';

const BLOCKCHAIN = 'ARC-TESTNET';

function parseArgs() {
  const dryRun = process.argv.includes('--dry-run');
  const nameArg = process.argv.find((a) => a.startsWith('--name='));
  const name = nameArg?.slice('--name='.length) ?? 'Zilla delivery agent (Arc Testnet)';
  return { dryRun, name };
}

async function main() {
  const { dryRun, name } = parseArgs();
  assertArcTestnetCircleCode(BLOCKCHAIN);

  const body = {
    walletSet: { name: `${name} wallet set` },
    wallets: {
      walletSetId: '<from createWalletSet>',
      blockchains: [BLOCKCHAIN],
      count: 1,
      accountType: 'SCA' as const,
    },
  };

  if (dryRun) {
    console.log('dry-run: Circle createWalletSet + createWallets (no credentials required)');
    console.log(JSON.stringify(body, null, 2));
    return;
  }

  const env = readCircleEnv(false);
  const client = initiateDeveloperControlledWalletsClient({
    apiKey: env.apiKey,
    entitySecret: env.entitySecret,
  });

  const walletSet = await client.createWalletSet({ name: body.walletSet.name });
  const walletSetId = walletSet.data?.walletSet?.id;
  if (!walletSetId) throw new Error('Wallet set creation returned no id');

  const wallets = await client.createWallets({
    walletSetId,
    blockchains: [BLOCKCHAIN],
    count: 1,
    accountType: 'SCA',
  });

  const wallet = wallets.data?.wallets?.[0];
  console.log('walletSetId:', walletSetId);
  console.log('agentWalletId:', wallet?.id ?? '(missing)');
  console.log('agentAddress:', wallet?.address ?? '(missing)');
  console.log('blockchain:', wallet?.blockchain ?? BLOCKCHAIN);
  console.log('accountType: SCA');
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});