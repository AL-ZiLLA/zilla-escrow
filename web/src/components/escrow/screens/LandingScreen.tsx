'use client';

import Link from 'next/link';
import { strings } from '@/lib/copy';
import { deployment } from '@/lib/escrow/deployment';
import { short, explorerAddrUrl } from '@/lib/escrow/model';
import { HeroArt } from '@/components/escrow/HeroArt';
import { ScreenFrame } from './shared';

export function LandingScreen({ demoMode }: { demoMode: boolean }) {
  return (
    <ScreenFrame screen="landing" demoMode={demoMode} workspace={false}>
      <section className="esc-hero">
        <div>
          <p className="esc-eyebrow">{strings.hero.eyebrow}</p>
          <h1>
            {strings.hero.line1}
            <br />
            {strings.hero.line2}
            <br />
            <span>{strings.hero.line3}</span>
          </h1>
          <p className="esc-hero-lede">{strings.hero.body}</p>
          <div className="esc-actions">
            <Link className="esc-button primary" href="/agreement">
              {strings.hero.open}
            </Link>
            <Link className="esc-button" href="/connect">
              {strings.hero.connect}
            </Link>
          </div>
          <p className="esc-meta">
            <Link href="/recorded">
              See the prior mock-token run ({deployment.txCount} transactions) →
            </Link>
          </p>
        </div>
        <HeroArt />
      </section>
      <ol className="esc-process">
        {[
          ['01', 'Agree scope', 'Both parties accept the exact scope.'],
          ['02', 'Fund milestone', 'The payment is held in escrow.'],
          ['03', 'Agent proves delivery', 'Evidence is matched to the scope.'],
          ['04', 'Client releases', 'One approval pays the provider.'],
        ].map(([n, t, p]) => (
          <li key={n}>
            <span>{n}</span>
            <h2>{t}</h2>
            <p>{p}</p>
          </li>
        ))}
      </ol>
      <section className="esc-why">
        <p className="esc-eyebrow">Why onchain</p>
        <div className="esc-columns-three">
          {[
            ['A shared record', 'Scope acceptance and changes leave an onchain event trail.'],
            ['Visible held funds', 'Both parties can inspect money held by the contract.'],
            ['Rules for every exit', 'Release, claim, refund or dispute determine how funds move.'],
          ].map(([t, p]) => (
            <div key={t}>
              <h2>{t}</h2>
              <p>{p}</p>
            </div>
          ))}
        </div>
        <p className="esc-meta">
          Escrow{' '}
          <a href={explorerAddrUrl(deployment.escrow)} target="_blank" rel="noreferrer">
            <code>{short(deployment.escrow)}</code> on Arbiscan ↗
          </a>{' '}
          ·{' '}
          <Link href="/recorded">
            See the prior mock-token run ({deployment.txCount} transactions) →
          </Link>
        </p>
      </section>
    </ScreenFrame>
  );
}
