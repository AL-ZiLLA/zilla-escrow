'use client';
import { useEffect, useRef, useState } from 'react';
import { strings } from '@/lib/copy';

function readPaused() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  return reduced.matches || localStorage.getItem('zilla-escrow-hero-paused') === 'true';
}

export function HeroArt({ src = '/zilla-z-3d.png' }: { src?: string }) {
  const [paused, setPaused] = useState(true);
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- sync client-only prefs after hydration (N2) */
    setHydrated(true);
    setPaused(readPaused());
    setSystemReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* eslint-enable react-hooks/set-state-in-effect */
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => {
      setSystemReducedMotion(reduced.matches);
      if (reduced.matches) setPaused(true);
    };
    reduced.addEventListener('change', motion);
    const visibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting));
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      reduced.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  const showToggle = hydrated && !systemReducedMotion;

  return (
    <div ref={ref} className="ze-hero-art">
      {/* Supplied decorative asset. Never substitute a generated mark. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- supplied brand asset */}
      <img
        src={src}
        width={1254}
        height={1254}
        alt=""
        style={{ animationPlayState: paused || offscreen || hidden ? 'paused' : 'running' }}
      />
      {showToggle ? (
        <button
          type="button"
          className="esc-hero-toggle"
          onClick={() => {
            setPaused((v) => {
              const next = !v;
              localStorage.setItem('zilla-escrow-hero-paused', String(next));
              return next;
            });
          }}
        >
          {paused ? strings.hero.resume : strings.hero.pause}
        </button>
      ) : systemReducedMotion ? (
        <p className="esc-meta esc-hero-motion-off">Motion off (system setting)</p>
      ) : null}
    </div>
  );
}