import { useEffect, useState } from 'react';
import './BootPreloader.css';

const MINIMUM_DISPLAY_MS = 600;
const FALLBACK_DISMISS_MS = 6000;
const FADE_OUT_MS = 300;

interface BootPreloaderProps {
  onComplete?: () => void;
}

export function BootPreloader({ onComplete }: BootPreloaderProps = {}) {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let ready = false;
    let minimumElapsed = false;
    let dismissStarted = false;
    let fadeTimer = 0;

    const dismiss = () => {
      if ((!ready || !minimumElapsed) && !dismissStarted) return;
      if (dismissStarted) return;
      dismissStarted = true;
      setLeaving(true);
      fadeTimer = window.setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, FADE_OUT_MS);
    };

    const readyFrame = window.requestAnimationFrame(() => {
      ready = true;
      dismiss();
    });
    const minimumTimer = window.setTimeout(() => {
      minimumElapsed = true;
      dismiss();
    }, MINIMUM_DISPLAY_MS);
    const fallbackTimer = window.setTimeout(() => {
      ready = true;
      minimumElapsed = true;
      dismiss();
    }, FALLBACK_DISMISS_MS);

    return () => {
      window.cancelAnimationFrame(readyFrame);
      window.clearTimeout(minimumTimer);
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(fadeTimer);
    };
  }, [onComplete]);

  if (!visible) return null;

  return (
    <div
      className={`cd-pulse-loader-overlay${leaving ? ' cd-pulse-loader-overlay--leaving' : ''}`}
      aria-hidden={leaving}
    >
      <div
        className="cd-pulse-loader"
        role="status"
        aria-label="Loading"
        aria-live="polite"
      >
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <p className="cd-pulse-loader-label">
        Preparing your Career Buddy workspace...
      </p>
    </div>
  );
}
