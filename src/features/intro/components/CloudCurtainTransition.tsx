import React, { useEffect, useState } from 'react';
import type { OwlSpeciesId } from '../../../shared/types/ecr';
import { soundEngine } from '../../../shared/utils/soundEngine';

interface CloudCurtainTransitionProps {
  species: OwlSpeciesId;
  soundEnabled: boolean;
  onComplete: () => void;
}

const LEFT_PUFFS = [
  { width: '48vmax', height: '48vmax', left: '-14vmax', top: '-16vmax' },
  { width: '36vmax', height: '36vmax', left: '16vmax', top: '-10vmax' },
  { width: '34vmax', height: '34vmax', left: '24vmax', top: '8vh' },
  { width: '46vmax', height: '46vmax', left: '-12vmax', top: '20vh' },
  { width: '32vmax', height: '32vmax', left: '28vmax', top: '28vh' },
  { width: '36vmax', height: '36vmax', left: '20vmax', top: '48vh' },
  { width: '48vmax', height: '48vmax', left: '-10vmax', top: '52vh' },
  { width: '34vmax', height: '34vmax', left: '14vmax', top: '70vh' },
] as const;

const RIGHT_PUFFS = [
  { width: '48vmax', height: '48vmax', right: '-14vmax', top: '-16vmax' },
  { width: '36vmax', height: '36vmax', right: '16vmax', top: '-10vmax' },
  { width: '34vmax', height: '34vmax', right: '24vmax', top: '8vh' },
  { width: '46vmax', height: '46vmax', right: '-12vmax', top: '20vh' },
  { width: '32vmax', height: '32vmax', right: '28vmax', top: '28vh' },
  { width: '36vmax', height: '36vmax', right: '20vmax', top: '48vh' },
  { width: '48vmax', height: '48vmax', right: '-10vmax', top: '52vh' },
  { width: '34vmax', height: '34vmax', right: '14vmax', top: '70vh' },
] as const;

export const CloudCurtainTransition: React.FC<CloudCurtainTransitionProps> = ({
  species,
  soundEnabled,
  onComplete,
}) => {
  const [parting, setParting] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let raf1 = 0;
    let raf2 = 0;
    let startPartTimer = 0;
    let doneTimer = 0;
    let cancelled = false;

    const holdBeforePartMs = reduced ? 80 : 180;
    const partDurationMs = reduced ? 560 : 1420;

    // Wait for two animation frames so the opaque cloud curtain paints on screen
    // BEFORE starting the reveal timers (prevents slow WebGL shader compilation
    // from eating the entire cloud-parting animation).
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        startPartTimer = window.setTimeout(() => {
          if (cancelled) return;
          setParting(true);
          soundEngine.wingFlap(soundEnabled);
          doneTimer = window.setTimeout(() => {
            if (!cancelled) onComplete();
          }, partDurationMs);
        }, holdBeforePartMs);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(startPartTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, soundEnabled]);

  return (
    <div
      className={`cb-clouds-overlay ${parting ? 'cb-clouds-overlay--parting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Opening the clouds to Origin Camp"
    >
      <div className="cb-clouds-sky-veil" aria-hidden="true" />
      <div className="cb-clouds-sunbeam" aria-hidden="true" />

      <div className="cb-cloud-bank cb-cloud-bank--left" aria-hidden="true">
        {LEFT_PUFFS.map((p, idx) => (
          <div
            key={`l-${idx}`}
            className="cb-cloud-puff"
            style={{
              width: p.width,
              height: p.height,
              left: p.left,
              top: p.top,
            }}
          />
        ))}
      </div>

      <div className="cb-cloud-bank cb-cloud-bank--right" aria-hidden="true">
        {RIGHT_PUFFS.map((p, idx) => (
          <div
            key={`r-${idx}`}
            className="cb-cloud-puff"
            style={{
              width: p.width,
              height: p.height,
              right: p.right,
              top: p.top,
            }}
          />
        ))}
      </div>

      <div className="cb-clouds-caption">
        {species === 'barn_owl' ? 'Silent wings entering Origin Camp...' : 'Soaring into Origin Camp...'}
      </div>
    </div>
  );
};
