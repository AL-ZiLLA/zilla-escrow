'use client';

import { defaultChain } from '@/lib/chains/config';
import { strings } from '@/lib/copy';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { CHAIN_ID } from '@/lib/escrow/model';

const chain = defaultChain();

export function NetworkSelector() {
  const { chainId, switchToAppChain } = useWallet();
  const ok = chainId === CHAIN_ID;

  return (
    <div className="esc-network" role="group" aria-label="Network">
      <span className="esc-network-name">{chain.name}</span>
      {!ok && chainId !== null ? (
        <button type="button" className="esc-button" onClick={() => void switchToAppChain()}>
          {strings.wallet.switch}
        </button>
      ) : null}
    </div>
  );
}