import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useMockStore } from '../store/mockStore';
import { usePwa } from './PwaContext';

interface PwaInstallPromptProps {
  bootDone: boolean;
}

export const PwaInstallPrompt: React.FC<PwaInstallPromptProps> = ({
  bootDone,
}) => {
  const {
    introStage,
    tourActive,
    characterTourActive,
    switchingTo3D,
  } = useMockStore(
    useShallow((s) => ({
      introStage: s.introStage,
      tourActive: s.tourActive,
      characterTourActive: s.characterTourActive,
      switchingTo3D: s.switchingTo3D,
    }))
  );

  const {
    isStandalonePwa,
    isPwaMode,
    isMobileBrowser,
    isIosDevice,
    canPromptInstall,
    justInstalled,
    installBannerDismissed,
    manualInstallOpen,
    triggerInstall,
    dismissInstallPrompt,
    closeManualInstallGuide,
    setInstallPromptVisible,
    setPwaPreview,
  } = usePwa();

  const [readyAfterDelay, setReadyAfterDelay] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Gentle 1.4s pause after boot completes so the popup never jolts learners
  useEffect(() => {
    if (!bootDone) return;
    const id = window.setTimeout(() => setReadyAfterDelay(true), 1400);
    return () => window.clearTimeout(id);
  }, [bootDone]);

  // Close manual install sheet on Escape
  useEffect(() => {
    if (!manualInstallOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeManualInstallGuide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [manualInstallOpen, closeManualInstallGuide]);

  const blockedByOverlay =
    !bootDone ||
    introStage !== null ||
    tourActive ||
    characterTourActive ||
    switchingTo3D;

  const showAutoMobilePopup =
    !blockedByOverlay &&
    readyAfterDelay &&
    isMobileBrowser &&
    !isPwaMode &&
    !isStandalonePwa &&
    !justInstalled &&
    !installBannerDismissed;

  const shouldRender = (manualInstallOpen || showAutoMobilePopup) && !isStandalonePwa;

  // Inform sibling floating widgets (e.g. StudentAiChatWidget) so they never overlap this sheet
  useEffect(() => {
    setInstallPromptVisible(shouldRender);
    return () => setInstallPromptVisible(false);
  }, [shouldRender, setInstallPromptVisible]);

  if (!shouldRender) {
    return null;
  }

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const outcome = await triggerInstall();
      if (outcome === 'dismissed') {
        dismissInstallPrompt();
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleClose = () => {
    if (manualInstallOpen) {
      closeManualInstallGuide();
    } else {
      dismissInstallPrompt();
    }
  };

  return (
    <div
      className="no-print pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[45] flex justify-center px-3 sm:px-4"
      aria-live="polite"
    >
      <section
        role="dialog"
        aria-label="Install Career Buddy mobile app"
        className="cb-glass-chrome toast-pop-in pointer-events-auto relative w-full max-w-md overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/95 p-4 text-[var(--cb-text)] shadow-2xl backdrop-blur-xl sm:p-5"
      >
        {/* Top subtle accent highlight line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-teal-500/70 to-transparent"
        />

        <div className="flex items-start gap-3.5">
          {/* App Emblem */}
          <div className="relative flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-teal-200/80 bg-[#EAF2FF] p-1 shadow-sm dark:border-teal-500/35">
            <img
              src="/icons/icon-192.png"
              alt=""
              className="h-full w-full rounded-xl object-contain"
            />
          </div>

          {/* Friendly Plain Copy */}
          <div className="min-w-0 flex-1 pr-6">
            <div className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
              <Smartphone className="h-3 w-3" />
              <span>Mobile App Ready</span>
            </div>
            <h2 className="mt-1 font-display text-base font-bold leading-snug text-[var(--cb-text)]">
              Install Career Buddy
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--cb-text-muted)]">
              Add Career Buddy to your Home Screen for quick one-tap access and a smooth mobile experience.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Dismiss install prompt"
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] transition hover:text-[var(--cb-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Platform-Adaptive Action Area */}
        <div className="mt-3.5">
          {justInstalled ? (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-300/70 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Career Buddy is installed! Open it from your Home Screen anytime.</span>
            </div>
          ) : canPromptInstall ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={installing}
                onClick={() => void handleInstallClick()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                <span>{installing ? 'Opening installer...' : 'Install App'}</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2.5 text-xs font-semibold text-[var(--cb-text-muted)] transition hover:text-[var(--cb-text)]"
              >
                Not now
              </button>
            </div>
          ) : isIosDevice ? (
            <div className="space-y-2.5">
              <div className="space-y-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 text-xs text-[var(--cb-text)]">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">
                    1
                  </span>
                  <span className="flex flex-wrap items-center gap-1 leading-snug">
                    Tap the{' '}
                    <strong className="inline-flex items-center gap-1 rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-1.5 py-0.5 text-[11px]">
                      <Share className="h-3 w-3 text-teal-600" />
                      Share
                    </strong>{' '}
                    button in your browser bar
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[11px] font-bold text-white">
                    2
                  </span>
                  <span className="flex flex-wrap items-center gap-1 leading-snug">
                    Scroll down and tap{' '}
                    <strong className="inline-flex items-center gap-1 rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-1.5 py-0.5 text-[11px]">
                      <PlusSquare className="h-3 w-3 text-teal-600" />
                      Add to Home Screen
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
                >
                  Got it
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeManualInstallGuide();
                    setPwaPreview(true);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
                >
                  <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                  <span>Preview App</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="flex items-start gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2.5 text-xs leading-relaxed text-[var(--cb-text)]">
                <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>
                  Open your browser menu (<strong>⋮</strong>) and tap{' '}
                  <strong>Install app</strong> or{' '}
                  <strong>Add to Home screen</strong>.
                </span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    closeManualInstallGuide();
                    setPwaPreview(true);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Preview Mobile App</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2.5 text-xs font-semibold text-[var(--cb-text-muted)] transition hover:text-[var(--cb-text)]"
                >
                  Not now
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
