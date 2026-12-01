#!/usr/bin/env tsx
/**
 * Register ERC-8004 identity from the Circle agent wallet.
 * @see https://docs.arc.io/arc/tutorials/register-your-first-ai-agent.md (register(string))
 * @see https://eips.ethereum.org/EIPS/eip-8004
 */
import { initiateDeveloperControlledWalletsClient } from '@circle-fin/developer-controlled-wallets';
import { assertArcTestnetCircleCode } from './lib/chain-guard';
import { readCircleEnv } from './lib/credentials';
import { encodeIdentityRegister, REGISTER_ABI_SIGNATURE } from './lib/calldata';
import { AGENT_CARD_URI, ARC_EXPLORER, IDENTITY_REGISTRY } from './lib/constants';

const BLOCKCHAIN = 'ARC-TESTNET';

function parseArgs() {
  const dryRun = process.argv.includes('--dry-run');
  const uriArg = process.argv.find((a) => a.startsWith('--uri='));
  const metadataUri = uriArg?.slice('--uri='.length) ?? AGENT_CARD_URI;
  return { dryRun, metadataUri };
}

async function waitTx(client: ReturnType<typeof initiateDeveloperControlledWalletsClient>, id: string): Promise<string> {
  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const { data } = await client.getTransaction({ id });
    if (data?.transaction?.state === 'COMPLETE' && data.transaction.txHash) return data.transaction.txHash;
    if (data?.transaction?.state === 'FAILED') throw new Error('Registration transaction FAILED');
  }
  throw new Error('Timed out waiting for registration');
}

async function main() {
  const { dryRun, metadataUri } = parseArgs();
  assertArcTestnetCircleCode(BLOCKCHAIN);
  const calldata = encodeIdentityRegister(metadataUri);

  if (dryRun) {
    console.log('dry-run: IdentityRegistry.register');
    console.log('target:', IDENTITY_REGISTRY);
    console.log('blockchain:', BLOCKCHAIN);
    console.log('abiFunctionSignature:', REGISTER_ABI_SIGNATURE);
    console.log('metadataUri:', metadataUri);
    console.log('calldata:', calldata);
    return;
  }

  const env = readCircleEnv(true);
  const client = initiateDeveloperControlledWalletsClient({
    apiKey: env.apiKey,
    entitySecret: env.entitySecret,
  });

  const tx = await client.createContractExecutionTransaction({
    walletId: env.agentWalletId!,
    contractAddress: IDENTITY_REGISTRY,
    abiFunctionSignature: REGISTER_ABI_SIGNATURE,
    abiParameters: [metadataUri],
    fee: { type: 'level', config: { feeLevel: 'MEDIUM' } },
  });

  const txId = tx.data?.id;
  if (!txId) throw new Error('Circle createContractExecutionTransaction returned no id');
  const txHash = await waitTx(client, txId);
  console.log('txHash:', txHash);
  console.log('explorer:', `${ARC_EXPLORER}/tx/${txHash}`);
  console.log('Retrieve agent id from IdentityRegistry Transfer events (tutorial step 5).');
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});