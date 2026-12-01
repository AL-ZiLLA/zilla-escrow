'use client';

import { enabledChains } from '@/lib/chains/config';
import { strings } from '@/lib/copy';
import { withChain } from '@/lib/chains/networkUi';
import { useWallet } from '@/lib/escrow/WalletProvider';

export function NetworkSelector() {
  const { chainId, appChain, switchToAppChain, writesAllowed, setSelectedChainId } =
    useWallet();
  const chains = enabledChains();

  if (chains.length > 1) {
    return (
      <div className="esc-network" role="group" aria-label="Network">
        <span className="esc-network-label">Required chain</span>
        <ul className="esc-network-list">
          {chains.map((c) => (
            <li key={c.chainId}>
              <button
                type="button"
                className="esc-button"
                aria-pressed={appChain.chainId === c.chainId}
                onClick={() => {
                  setSelectedChainId(c.chainId);
                  if (chainId !== c.chainId) void switchToAppChain(c.chainId);
                }}
              >
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const ok = writesAllowed && chainId !== null;

  return (
    <div className="esc-network" role="group" aria-label="Network">
      <span className="esc-network-name">{appChain.name}</span>
      {!ok && chainId !== null ? (
        <button type="button" className="esc-button" onClick={() => void switchToAppChain()}>
          {withChain(strings.wallet.switch, appChain)}
        </button>
      ) : null}
    </div>
  );
}