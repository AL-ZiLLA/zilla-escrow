'use client';

import { useCallback, useState } from 'react';
import { type Address } from 'viem';
import type { EscrowPublicClient, EscrowSigner } from '@/lib/escrow/onchain';
import type { Hex, TxState } from '@/lib/escrow/design-model';
import { mapWriteError } from '@/lib/escrow/errors';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function useEscrowAction() {
  const { walletClient, publicClient, address, appChain, writesAllowed, switchToAppChain } = useWallet();
  const [txNote, setTxNote] = useState('');
  const [live, setLive] = useState<TxState>({ status: 'idle' });

  const ensureReady = useCallback(async (): Promise<{
    wallet: EscrowSigner;
    publicClient: EscrowPublicClient;
    account: Address;
    chain: typeof appChain;
  }> => {
    if (!walletClient || !publicClient || !address) throw new Error('Connect a wallet first.');
    if (!writesAllowed) await switchToAppChain();
    if (!appChain.escrow.address) throw new Error('Demo agreement is not ready yet.');
    return {
      wallet: walletClient as EscrowSigner,
      publicClient: publicClient! as EscrowPublicClient,
      account: address,
      chain: appChain,
    };
  }, [address, appChain, publicClient, switchToAppChain, walletClient, writesAllowed]);

  const run = useCallback(
    async (
      label: string,
      fn: (
        ctx: Awaited<ReturnType<typeof ensureReady>>,
      ) => Promise<{ hash: Hex; blockNumber: bigint }>,
    ) => {
      setTxNote(`Waiting for wallet: ${label}`);
      setLive({ status: 'waiting' });
      try {
        const ctx = await ensureReady();
        setTxNote(`Pending: ${label}`);
        setLive({ status: 'waiting' });
        const receipt = await fn(ctx);
        setLive({
          status: 'confirmed',
          receipt: {
            hash: receipt.hash,
            chainId: ctx.chain.chainId as typeof ctx.chain.chainId,
            blockNumber: receipt.blockNumber,
            status: 'success',
          },
        });
        setTxNote('Transaction confirmed.');
        return receipt;
      } catch (e) {
        const message = mapWriteError(e);
        setLive({ status: 'failed', message });
        setTxNote(message);
        throw e;
      }
    },
    [ensureReady],
  );

  return { run, txNote, setTxNote, live, setLive, ensureReady, writesBlocked: !address };
}

export function useWalletWrite() {
  return useEscrowAction();
}