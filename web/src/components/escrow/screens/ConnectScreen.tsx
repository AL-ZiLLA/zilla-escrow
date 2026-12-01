'use client';

import Link from 'next/link';
import { useState } from 'react';
import { strings } from '@/lib/copy';
import { withChain } from '@/lib/chains/networkUi';
import { useWallet } from '@/lib/escrow/WalletProvider';
import { ErrorState } from '@/components/escrow/ErrorState';
import { HashValue } from '@/components/escrow/HashValue';
import { StatusChip } from '@/components/escrow/StatusChip';
import { PageTitle, ScreenFrame, TxLiveRegion, useScreenRole } from './shared';

export function ConnectScreen({ demoMode }: { demoMode: boolean }) {
  const role = useScreenRole(demoMode);
  const { address, connect, connecting, chainId, switchToAppChain, appChain: chain } = useWallet();
  const [status, setStatus] = useState<string>('');

  const wrongNetwork = address && chainId !== null && chainId !== chain.chainId;

  const live =
    connecting || wrongNetwork
      ? strings.wallet.connecting
      : address && !wrongNetwork
        ? strings.wallet.connected
            .replace('{roles}', role)
            .replace('{network}', chain.name)
        : '';

  return (
    <ScreenFrame screen="connect" demoMode={demoMode}>
      <PageTitle eyebrow="02 · Wallet" description={strings.wallet.disconnected}>
        Your wallet.
        <br />
        Your approval.
      </PageTitle>
      <TxLiveRegion message={live} />
      <div className="esc-two-col">
        <section className="esc-panel">
          <p className="esc-eyebrow">Connect</p>
          <h2>Connect to {chain.name}.</h2>
          <div className="esc-stack">
            <button
              type="button"
              className="esc-wallet-option"
              disabled={connecting}
              onClick={() =>
                void connect()
                  .then(() => setStatus(strings.wallet.connected.replace('{roles}', role).replace('{network}', chain.name)))
                  .catch(() => setStatus(strings.wallet.notInstalled))
              }
            >
              <span>{strings.wallet.connect}</span>
              <small>Injected browser wallet</small>
            </button>
          </div>
          {!address && status === strings.wallet.notInstalled ? (
            <p role="status">{strings.wallet.notInstalled}</p>
          ) : null}
          {wrongNetwork ? (
            <>
              <ErrorState code="WrongNetwork" message={withChain(strings.wallet.wrongNetwork, chain)} />
              <button
                type="button"
                className="esc-button primary"
                onClick={() => void switchToAppChain().catch(() => setStatus(strings.wallet.switchRejected))}
              >
                {withChain(strings.wallet.switch, chain)}
              </button>
            </>
          ) : null}
          {address && !wrongNetwork ? (
            <>
              <StatusChip status="Confirmed" detail={strings.global.preview} />
              <p>
                Agreement role: {role}.{' '}
                {demoMode ? 'Role may be selected in demo mode, not detected from the wallet.' : strings.wallet.viewer}
              </p>
              <HashValue value={address} kind="address" />
              <Link className="esc-button primary" href="/agreement">
                {strings.hero.open}
              </Link>
            </>
          ) : null}
        </section>
        <section className="esc-panel">
          <p className="esc-eyebrow">Before you sign</p>
          <h2>Free tokens. Clear steps.</h2>
          <p>
            Chain ID <code>{chain.chainId}</code>.{' '}
            {chain.nativeCurrency.symbol === 'USDC'
              ? 'Official test USDC pays network fees and funds milestones.'
              : `Test ${chain.nativeCurrency.symbol} pays network fees. Official test USDC funds milestones.`}{' '}
            Neither has real value here.
          </p>
          <p>{withChain(strings.faucet.help, chain)}</p>
          <p className="esc-meta">{strings.faucet.limit}</p>
          <a className="esc-button" href={chain.faucets.usdc} target="_blank" rel="noreferrer">
            {strings.faucet.USDC}
          </a>
          <p className="esc-meta">
            Party names come from the design fixture. Wallet addresses appear only after you create and accept an
            agreement on chain.
          </p>
        </section>
      </div>
    </ScreenFrame>
  );
}