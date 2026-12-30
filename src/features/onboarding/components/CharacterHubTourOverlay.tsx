import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Feather,
  Palette,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { getColorTheme } from '../../../shared/theme/themes';
import { getOnboardingPrimaryButtonStyle } from '../onboardingTheme';

interface CharacterTourStep {
  id: string;
  title: string;
  description: string;
  highlights?: { label: string; detail: string; accent: string }[];
  icon: React.ComponentType<{ className?: string }>;
  selector: string;
  requiresCustomizeTab?: boolean;
  radius?: number;
  padding?: number;
}

const CHARACTER_TOUR_STEPS: CharacterTourStep[] = [
  {
    id: 'preview',
    title: 'Meet Your Flying Companion',
    description:
      'Try Hover, Glide, Perch, and Natural feathers right under your owl. This companion flies with you on every world map and grows through 6 phases as you level up!',
    icon: Feather,
    selector: '[data-tour="char-preview"]',
    requiresCustomizeTab: true,
    radius: 20,
    padding: 8,
  },
  {
    id: 'species',
    title: 'Why Your Owl Build Matters',
    description:
      'Each owl gives you different real gameplay perks—and there is zero stress because you can switch freely anytime!',
    highlights: [
      {
        label: 'Great Horned Owl · Speed & Power',
        detail: '+6 ATK · +4 DEX · +20% flight speed · 45m heart regen (−15m) · +2 bonus mission coins.',
        accent: '#0ea5e9',
      },
      {
        label: 'Barn Owl · Stealth & Detection',
        detail: '+6 INT · +4 DEF · +60% sonar detection radar · 1 free Owl Insight hint.',
        accent: '#a855f7',
      },
    ],
    icon: Shield,
    selector: '[data-tour="char-species"]',
    requiresCustomizeTab: true,
    radius: 20,
    padding: 8,
  },
  {
    id: 'colors',
    title: 'Modules, Patterns & Flight Colors',
    description:
      'Pick a theme-synced palette or fine-tune individual colors, wing patterns, and glowing flight trails. Every change updates live across both 3D and 2D maps.',
    icon: Palette,
    selector: '[data-tour="char-colors"]',
    requiresCustomizeTab: true,
    radius: 20,
    padding: 8,
  },
  {
    id: 'identity',
    title: 'Your Hero Identity',
    description:
      'Personalize your Hero Callsign, name your flying owl, and add a motto so every quest and trophy feels uniquely yours.',
    icon: Sparkles,
    selector: '[data-tour="char-identity"]',
    requiresCustomizeTab: true,
    radius: 20,
    padding: 8,
  },
  {
    id: 'tabs',
    title: 'Explore All 4 Character Tabs',
    description:
      'Use Customize Owl for looks, Gear Shop to spend Career Coins on accessories, Stats & Hearts to check your active perks, and Progress & Badges to showcase your trophies.',
    icon: Trophy,
    selector: '[data-tour="char-tabs"]',
    requiresCustomizeTab: false,
    radius: 16,
    padding: 8,
  },
];

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

function isElementVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}

function findTargetRect(step: CharacterTourStep): {
  rect: SpotlightRect | null;
  primaryEl: Element | null;
} {
  if (typeof window === 'undefined') return { rect: null, primaryEl: null };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = step.padding ?? 8;
  const radius = step.radius ?? 16;

  const match = Array.from(document.querySelectorAll(step.selector)).find(isElementVisible);
  if (!match) return { rect: null, primaryEl: null };

  const r = match.getBoundingClientRect();
  const left = Math.max(4, r.left - pad);
  const top = Math.max(4, r.top - pad);
  const right = Math.min(vw - 4, r.left + r.width + pad);
  const bottom = Math.min(vh - 4, r.top + r.height + pad);
  return {
    rect: {
      left,
      top,
      width: Math.max(24, right - left),
      height: Math.max(24, bottom - top),
      radius,
    },
    primaryEl: match,
  };
}

interface CharacterHubTourOverlayProps {
  onEnsureCustomizeTab: () => void;
}

export const CharacterHubTourOverlay: React.FC<CharacterHubTourOverlayProps> = ({
  onEnsureCustomizeTab,
}) => {
  const {
    role,
    activeSection,
    authSession,
    appearance,
    onboarding,
    tourActive,
    characterTourActive,
    switchingTo3D,
    introStage,
    startCharacterTour,
    completeCharacterTour,
    skipCharacterTour,
  } = useMockStore();

  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [cardHeight, setCardHeight] = useState(320);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasActiveRef = useRef(false);
  const observedElRef = useRef<Element | null>(null);

  const activeTheme = getColorTheme(appearance?.colorTheme);
  const { isPwaMode } = usePwa();
  const isLiquidGlass = activeTheme.id === 'liquid-glass';
  const primaryBtnStyle = useMemo(
    () => getOnboardingPrimaryButtonStyle(activeTheme),
    [activeTheme]
  );

  const isEligibleLearner =
    role === 'learner' &&
    authSession.isAuthenticated &&
    activeSection === 'character' &&
    !tourActive &&
    !switchingTo3D &&
    introStage === null;

  // Auto-start ONCE for first-time registered learners entering Character Hub
  useEffect(() => {
    if (!isEligibleLearner || characterTourActive) return;
    if (onboarding?.hasCompletedCharacterTour) return;
    if (onboarding?.hintsEnabled === false) return;

    const timer = window.setTimeout(() => {
      const latest = useMockStore.getState();
      if (
        latest.role === 'learner' &&
        latest.authSession.isAuthenticated &&
        latest.activeSection === 'character' &&
        !latest.tourActive &&
        !latest.switchingTo3D &&
        latest.introStage === null &&
        !latest.onboarding?.hasCompletedCharacterTour &&
        latest.onboarding?.hintsEnabled !== false &&
        !latest.characterTourActive
      ) {
        onEnsureCustomizeTab();
        latest.startCharacterTour();
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [
    isEligibleLearner,
    characterTourActive,
    onboarding?.hasCompletedCharacterTour,
    onboarding?.hintsEnabled,
    startCharacterTour,
    onEnsureCustomizeTab,
  ]);

  // Reset to Step 1 and ensure Customize tab is visible when opened
  useEffect(() => {
    if (characterTourActive && isEligibleLearner) {
      if (!wasActiveRef.current) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        setStepIndex(0);
        onEnsureCustomizeTab();
      }
      wasActiveRef.current = true;
    } else if (wasActiveRef.current) {
      wasActiveRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && document.contains(prev)) {
        window.setTimeout(() => prev.focus(), 0);
      }
    }
  }, [characterTourActive, isEligibleLearner, onEnsureCustomizeTab]);

  const currentStep =
    CHARACTER_TOUR_STEPS[Math.min(stepIndex, CHARACTER_TOUR_STEPS.length - 1)];

  useEffect(() => {
    if (!characterTourActive || !isEligibleLearner) return;
    if (currentStep.requiresCustomizeTab) {
      onEnsureCustomizeTab();
    }
    const id = window.setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(id);
  }, [characterTourActive, isEligibleLearner, stepIndex, currentStep, onEnsureCustomizeTab]);

  const measureCurrentStep = useCallback(() => {
    if (!characterTourActive || !isEligibleLearner) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const { rect, primaryEl } = findTargetRect(currentStep);
    setSpotlight(rect);
    observedElRef.current = primaryEl;
    if (dialogRef.current) {
      const measured = Math.ceil(dialogRef.current.getBoundingClientRect().height);
      if (measured > 140) setCardHeight(measured);
    }
  }, [characterTourActive, isEligibleLearner, currentStep]);

  useLayoutEffect(() => {
    if (!characterTourActive || !isEligibleLearner) return;
    const initial = findTargetRect(currentStep);
    if (initial.primaryEl) {
      const r = initial.primaryEl.getBoundingClientRect();
      const bottomSafe = isPwaMode ? 112 : 24;
      if (r.top < 72 || r.bottom > window.innerHeight - bottomSafe) {
        initial.primaryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    measureCurrentStep();
  }, [characterTourActive, isEligibleLearner, isPwaMode, currentStep, measureCurrentStep]);

  useEffect(() => {
    if (!characterTourActive || !isEligibleLearner) return;

    const raf1 = window.requestAnimationFrame(measureCurrentStep);
    const settleTimer = window.setTimeout(measureCurrentStep, 360);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureCurrentStep());
      if (observedElRef.current) ro.observe(observedElRef.current);
      ro.observe(document.documentElement);
    }

    window.addEventListener('resize', measureCurrentStep);
    window.addEventListener('scroll', measureCurrentStep, true);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      window.removeEventListener('resize', measureCurrentStep);
      window.removeEventListener('scroll', measureCurrentStep, true);
    };
  }, [characterTourActive, isEligibleLearner, currentStep, measureCurrentStep]);

  useEffect(() => {
    if (!characterTourActive || !isEligibleLearner) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        skipCharacterTour();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex >= CHARACTER_TOUR_STEPS.length - 1) {
          completeCharacterTour();
        } else {
          setStepIndex((p) => p + 1);
        }
        return;
      }
      if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault();
        setStepIndex((p) => p - 1);
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled'));
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    characterTourActive,
    isEligibleLearner,
    stepIndex,
    skipCharacterTour,
    completeCharacterTour,
  ]);

  if (!characterTourActive || !isEligibleLearner || typeof document === 'undefined') {
    return null;
  }

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === CHARACTER_TOUR_STEPS.length - 1;
  const isMobile = viewport.w < 1024;
  const StepIcon = currentStep.icon;

  const cardWidth = Math.min(368, viewport.w - 24);
  const safeCardHeight = Math.max(280, cardHeight);
  const bottomReserve = isPwaMode ? 104 : 16;
  const maxTop = Math.max(12, viewport.h - safeCardHeight - bottomReserve);
  const gap = 14;

  let cardStyle: React.CSSProperties;
  if (!spotlight) {
    cardStyle = {
      width: cardWidth,
      left: Math.max(12, (viewport.w - cardWidth) / 2),
      top: Math.max(12, Math.min(maxTop, (viewport.h - safeCardHeight) / 2)),
    };
  } else if (isMobile) {
    const spaceBelow = viewport.h - (spotlight.top + spotlight.height);
    const spaceAbove = spotlight.top;
    const placeBelow = spaceBelow >= safeCardHeight + gap || spaceBelow >= spaceAbove;
    const top = placeBelow
      ? Math.min(maxTop, spotlight.top + spotlight.height + gap)
      : Math.max(12, spotlight.top - safeCardHeight - gap);
    cardStyle = {
      width: cardWidth,
      left: Math.max(12, (viewport.w - cardWidth) / 2),
      top: Math.max(12, Math.min(maxTop, top)),
    };
  } else {
    const spaceRight = viewport.w - (spotlight.left + spotlight.width);
    const spaceLeft = spotlight.left;
    const spaceBelow = viewport.h - (spotlight.top + spotlight.height);
    const spaceAbove = spotlight.top;

    let left = Math.max(16, (viewport.w - cardWidth) / 2);
    let top = Math.max(16, Math.min(maxTop, (viewport.h - safeCardHeight) / 2));

    if (spaceBelow >= safeCardHeight + gap + 12) {
      left = Math.min(
        viewport.w - cardWidth - 16,
        Math.max(16, spotlight.left + spotlight.width / 2 - cardWidth / 2)
      );
      top = Math.min(maxTop, spotlight.top + spotlight.height + gap);
    } else if (spaceAbove >= safeCardHeight + gap + 12) {
      left = Math.min(
        viewport.w - cardWidth - 16,
        Math.max(16, spotlight.left + spotlight.width / 2 - cardWidth / 2)
      );
      top = Math.max(16, Math.min(maxTop, spotlight.top - safeCardHeight - gap));
    } else if (spaceRight >= cardWidth + gap + 12) {
      left = spotlight.left + spotlight.width + gap;
      top = Math.min(maxTop, Math.max(16, spotlight.top + 8));
    } else if (spaceLeft >= cardWidth + gap + 12) {
      left = spotlight.left - cardWidth - gap;
      top = Math.min(maxTop, Math.max(16, spotlight.top + 8));
    }

    cardStyle = { width: cardWidth, left, top };
  }

  const maskId = 'cb-character-tour-spotlight-mask';

  return createPortal(
    <div className="no-print fixed inset-0 z-[60]" aria-live="polite">
      {/* Dimmed Backdrop with Transparent SVG Spotlight Cutout */}
      <svg
        aria-hidden="true"
        className="pointer-events-auto fixed inset-0 h-full w-full"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        onClick={(e) => e.stopPropagation()}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            {spotlight && (
              <rect
                x={spotlight.left}
                y={spotlight.top}
                width={spotlight.width}
                height={spotlight.height}
                rx={spotlight.radius}
                ry={spotlight.radius}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill={activeTheme.isDark ? 'rgba(2, 6, 23, 0.72)' : 'rgba(15, 23, 42, 0.56)'}
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Glowing Spotlight Ring */}
      {spotlight && (
        <div
          key={currentStep.id}
          aria-hidden="true"
          className="onboarding-spotlight-ring pointer-events-none fixed z-[65]"
          style={{
            left: spotlight.left,
            top: spotlight.top,
            width: spotlight.width,
            height: spotlight.height,
            borderRadius: spotlight.radius,
            border: `2.5px solid ${activeTheme.tokens.primary}`,
            boxShadow: `0 0 0 4px color-mix(in srgb, ${activeTheme.tokens.primary} 28%, transparent), 0 0 28px color-mix(in srgb, ${activeTheme.tokens.accent} 45%, transparent)`,
          }}
        />
      )}

      {/* Coach-Mark Card */}
      <div
        key={`char-card-${currentStep.id}`}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-tour-title"
        aria-describedby="character-tour-desc"
        className={`fixed z-[70] rounded-2xl border p-4 shadow-2xl sm:p-5 ${
          isLiquidGlass ? 'cb-glass-chrome' : ''
        }`}
        style={{
          ...cardStyle,
          ...(isLiquidGlass
            ? {}
            : {
                backgroundColor: activeTheme.tokens.surface,
                borderColor: activeTheme.tokens.border,
              }),
          color: activeTheme.tokens.text,
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: activeTheme.tokens.primarySoft,
                color: activeTheme.tokens.primaryText,
              }}
            >
              <StepIcon className="h-4 w-4" />
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 font-game text-[11px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: activeTheme.tokens.surfaceMuted,
                color: activeTheme.tokens.textMuted,
              }}
            >
              Step {stepIndex + 1} of {CHARACTER_TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={skipCharacterTour}
            aria-label="Close Character Hub tour"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:opacity-80 focus:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: activeTheme.tokens.surfaceAlt,
              color: activeTheme.tokens.textMuted,
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="character-tour-title"
          className="mt-3 font-display text-base font-bold leading-snug sm:text-lg"
          style={{ color: activeTheme.tokens.text }}
        >
          {currentStep.title}
        </h2>
        <p
          id="character-tour-desc"
          className="mt-1.5 text-xs leading-relaxed sm:text-sm"
          style={{ color: activeTheme.tokens.textMuted }}
        >
          {currentStep.description}
        </p>

        {currentStep.highlights && currentStep.highlights.length > 0 && (
          <div className="mt-3 space-y-2">
            {currentStep.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border px-3 py-2 text-xs"
                style={{
                  backgroundColor: activeTheme.tokens.surfaceAlt,
                  borderColor: `color-mix(in srgb, ${item.accent} 42%, ${activeTheme.tokens.border})`,
                }}
              >
                <p
                  className="font-display font-bold"
                  style={{ color: activeTheme.tokens.text }}
                >
                  {item.label}
                </p>
                <p
                  className="mt-0.5 text-[11px] leading-snug"
                  style={{ color: activeTheme.tokens.textMuted }}
                >
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {CHARACTER_TOUR_STEPS.map((step, idx) => (
              <span
                key={step.id}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: idx === stepIndex ? 20 : 6,
                  backgroundColor:
                    idx <= stepIndex
                      ? activeTheme.tokens.primary
                      : activeTheme.tokens.border,
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={skipCharacterTour}
            className="rounded-lg px-2 py-1 text-xs font-semibold underline-offset-2 transition hover:underline focus:outline-none focus-visible:ring-2"
            style={{ color: activeTheme.tokens.textMuted }}
          >
            Skip
          </button>
        </div>

        <div
          className="mt-3 flex items-center justify-between gap-2 border-t pt-3"
          style={{ borderColor: activeTheme.tokens.border }}
        >
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: activeTheme.tokens.surfaceAlt,
              borderColor: activeTheme.tokens.border,
              color: activeTheme.tokens.text,
            }}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <button
            ref={primaryBtnRef}
            type="button"
            onClick={() => {
              if (isLast) {
                completeCharacterTour();
              } else {
                setStepIndex((prev) => Math.min(CHARACTER_TOUR_STEPS.length - 1, prev + 1));
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
            style={primaryBtnStyle}
          >
            <span>{isLast ? 'Got it!' : 'Next'}</span>
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
