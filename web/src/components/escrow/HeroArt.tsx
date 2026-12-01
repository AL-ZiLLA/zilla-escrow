'use client';
import { useEffect, useRef, useState } from 'react';
import { strings } from '@/lib/copy';

function readPaused() {
  if (typeof window === 'undefined') return true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  return reduced.matches || localStorage.getItem('zilla-escrow-hero-paused') === 'true';
}

export function HeroArt({ src = '/zilla-z-3d.png' }: { src?: string }) {
  const [paused, setPaused] = useState(readPaused);
  const [offscreen, setOffscreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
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
      {!systemReducedMotion ? (
        <button
          type="button"
          className="esc-hero-toggle"
          onClick={() => {
            setPaused((v) => {
              localStorage.setItem('zilla-escrow-hero-paused', String(!v));
              return !v;
            });
          }}
        >
          {paused ? strings.hero.resume : strings.hero.pause}
        </button>
      ) : (
        <p className="esc-meta esc-hero-motion-off">Motion off (system setting)</p>
      )}
    </div>
  );
}