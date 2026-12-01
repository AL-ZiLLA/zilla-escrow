#!/usr/bin/env tsx
/**
 * Provider calls ZillaEscrow.setAgent(agreementId, agent, agentIdentityId) before acceptance.
 * Live runs use PROVIDER_PK from KEYS_FILE (provider wallet, not the Circle agent wallet).
 */
import { readFileSync } from 'node:fs';
import { createWalletClient, http, type Address, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { assertArcTestnetChainId, ARC_TESTNET_CHAIN_ID } from './lib/chain-guard';
import { encodeSetAgent } from './lib/calldata';
import { ARC_EXPLORER, ARC_V4_ESCROW } from './lib/constants';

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
  const agent = argValue('--agent');
  const identity = argValue('--identity');
  if (!agreement || !agent || !identity) {
    throw new Error('Usage: bind-identity.ts --agreement <id> --agent <address> --identity <erc8004 id> [--dry-run]');
  }
  return {
    dryRun,
    agreementId: BigInt(agreement),
    agent: agent as Address,
    agentIdentityId: BigInt(identity),
  };
}

function providerAccount() {
  const keysFile = process.env.KEYS_FILE;
  if (!keysFile) throw new Error('KEYS_FILE is required for live bind (provider private key).');
  const line = readFileSync(keysFile, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.startsWith('PROVIDER_PK='));
  if (!line) throw new Error('PROVIDER_PK missing from KEYS_FILE');
  const raw = line.slice('PROVIDER_PK='.length).replace(/^["']|["']$/g, '');
  const pk = (raw.startsWith('0x') ? raw : `0x${raw}`) as Hex;
  return privateKeyToAccount(pk);
}

async function main() {
  const { dryRun, agreementId, agent, agentIdentityId } = parseArgs();
  assertArcTestnetChainId(ARC_TESTNET_CHAIN_ID);
  const calldata = encodeSetAgent(agreementId, agent, agentIdentityId);

  if (dryRun) {
    console.log('dry-run: setAgent');
    console.log('target:', ARC_V4_ESCROW);
    console.log('chainId:', ARC_TESTNET_CHAIN_ID);
    console.log('calldata:', calldata);
    return;
  }

  const account = providerAccount();
  const client = createWalletClient({
    account,
    chain: {
      id: ARC_TESTNET_CHAIN_ID,
      name: 'Arc Testnet',
      nativeCurrency: { name: 'USDC', symbol: 'USDC', decimals: 18 },
      rpcUrls: { default: { http: [RPC] } },
    },
    transport: http(RPC),
  });

  const hash = await client.writeContract({
    address: ARC_V4_ESCROW,
    abi: [{ type: 'function', name: 'setAgent', inputs: [{ type: 'uint256' }, { type: 'address' }, { type: 'uint256' }], outputs: [], stateMutability: 'nonpayable' }],
    functionName: 'setAgent',
    args: [agreementId, agent, agentIdentityId],
  });
  console.log('txHash:', hash);
  console.log('explorer:', `${ARC_EXPLORER}/tx/${hash}`);
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});