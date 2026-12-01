#!/usr/bin/env tsx
/**
 * Dry-run AgentSpendPolicy constructor args / deploy calldata for Arc Testnet operator deploy.
 * Live broadcast is operator-only (forge script DeploySpendPolicy.s.sol).
 */
import { getAddress, type Address } from 'viem';
import { assertArcTestnetChainId, assertArcTestnetCircleCode, ARC_TESTNET_CHAIN_ID } from './lib/chain-guard';
import { ARC_USDC_ERC20 } from './lib/constants';

const BLOCKCHAIN = 'ARC-TESTNET';

/** Circle SCA from chain config (deploy-time default; operator may call setSpender later). */
const DEFAULT_SPENDER = '0xE74AAA72a56eb4B10e059579313D7a999Ac0f150' as Address;

function argValue(flag: string): string | undefined {
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  if (i >= 0) return process.argv[i + 1];
  return undefined;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  if (!dryRun) {
    throw new Error('Usage: deploy-spend-policy.ts --dry-run [--owner <address>] [--spender <address>]');
  }

  assertArcTestnetCircleCode(BLOCKCHAIN);
  assertArcTestnetChainId(ARC_TESTNET_CHAIN_ID);

  const owner = getAddress(argValue('--owner') ?? '0xAA91Cce1E77930B24760cF9CFAeD1d6cBd5ed162');
  const spender = getAddress(argValue('--spender') ?? DEFAULT_SPENDER);
  const token = getAddress(ARC_USDC_ERC20);

  console.log('dry-run: AgentSpendPolicy deployment (no tx sent)');
  console.log('chainId:', ARC_TESTNET_CHAIN_ID);
  console.log('blockchain:', BLOCKCHAIN);
  console.log('constructor: AgentSpendPolicy(token, owner, spender)');
  console.log('token (Arc official test USDC, 6-dec ERC-20):', token);
  console.log('owner:', owner);
  console.log('spender:', spender);
  console.log('');
  console.log('Operator follow-up (after broadcast): setLimits(1000000, 2000000, 86400); setRecipient(demo, true); deposit via faucet USDC.');
  console.log('forge: cd contracts && forge script script/DeploySpendPolicy.s.sol:DeploySpendPolicy --rpc-url arc_testnet');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});