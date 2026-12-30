import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  MessageCircleHeart,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { COLOR_THEMES, getColorTheme } from '../../../shared/theme/themes';
import { getOnboardingPrimaryButtonStyle } from '../onboardingTheme';

interface TourStepConfig {
  id: string;
  title: string;
  description: string;
  mobileDescription?: string;
  pwaDescription?: string;
  icon: React.ComponentType<{ className?: string }>;
  selectors: string[];
  /** Union multiple visible elements (used for desktop sidebar nav group) */
  unionSelectors?: string[];
  mobileSelectors?: string[];
  radius?: number;
  padding?: number;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'stages',
    title: 'Your Quest Stages & Menu',
    description:
      'Use My World Map and the 5 quest stages on the left to move smoothly from About Me all the way to your Trophy Case.',
    mobileDescription:
      'Tap this menu button anytime to open My World Map and jump between all 5 quest stages.',
    pwaDescription:
      'Tap any icon along the bottom navigation bar to move between My World Map and all 5 quest stages.',
    icon: Compass,
    selectors: ['[data-tour="beads-nav"]', '[data-tour="sidebar-stages"]'],
    unionSelectors: [
      '[data-tour="sidebar-world-map"]',
      '[data-tour="sidebar-stages"]',
    ],
    mobileSelectors: ['[data-tour="beads-nav"]', '[data-tour="header-mobile-menu"]'],
    radius: 22,
    padding: 8,
  },
  {
    id: 'character',
    title: 'Your Character Hub',
    description:
      'Tap your level badge to customize your flying owl, equip cool gear, check your Focus Hearts, and view your badges.',
    icon: Sparkles,
    selectors: [
      '[data-tour="header-character-badge"]',
      '[data-tour="sidebar-character"]',
    ],
    radius: 14,
    padding: 6,
  },
  {
    id: 'settings',
    title: 'Settings & Profile',
    description: `Switch between ${COLOR_THEMES.length} color themes, dark mode, falling effects, and smooth 2D or 3D mode anytime—or update your photo.`,
    icon: Settings,
    selectors: ['[data-tour="header-settings-profile"]'],
    radius: 14,
    padding: 6,
  },
  {
    id: 'assistant',
    title: "Dr Who's-Who AI Helper",
    description:
      "Need a hint or forgot where something lives? Tap Dr Who's-Who in the corner for friendly, stress-free directions anytime.",
    icon: MessageCircleHeart,
    selectors: ['[data-tour="assistant-launcher"]'],
    radius: 20,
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
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  return true;
}

function findTargetRect(step: TourStepConfig): {
  rect: SpotlightRect | null;
  primaryEl: Element | null;
} {
  if (typeof window === 'undefined') return { rect: null, primaryEl: null };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw < 1024;
  const pad = step.padding ?? 8;
  const radius = step.radius ?? 14;

  if (isMobile && step.mobileSelectors?.length) {
    for (const sel of step.mobileSelectors) {
      const candidates = Array.from(document.querySelectorAll(sel));
      const match = candidates.find(isElementVisible);
      if (match) {
        const r = match.getBoundingClientRect();
        return {
          rect: clampRectToViewport(r, pad, radius, vw, vh),
          primaryEl: match,
        };
      }
    }
  }

  if (!isMobile && step.unionSelectors?.length) {
    const visibleEls: Element[] = [];
    for (const sel of step.unionSelectors) {
      const candidates = Array.from(document.querySelectorAll(sel));
      const match = candidates.find(isElementVisible);
      if (match) visibleEls.push(match);
    }
    if (visibleEls.length > 0) {
      let minLeft = Infinity;
      let minTop = Infinity;
      let maxRight = -Infinity;
      let maxBottom = -Infinity;
      for (const el of visibleEls) {
        const r = el.getBoundingClientRect();
        minLeft = Math.min(minLeft, r.left);
        minTop = Math.min(minTop, r.top);
        maxRight = Math.max(maxRight, r.right);
        maxBottom = Math.max(maxBottom, r.bottom);
      }
      return {
        rect: clampRectToViewport(
          {
            left: minLeft,
            top: minTop,
            width: maxRight - minLeft,
            height: maxBottom - minTop,
          },
          pad,
          radius,
          vw,
          vh
        ),
        primaryEl: visibleEls[0],
      };
    }
  }

  for (const sel of step.selectors) {
    const candidates = Array.from(document.querySelectorAll(sel));
    const match = candidates.find(isElementVisible);
    if (match) {
      const r = match.getBoundingClientRect();
      return {
        rect: clampRectToViewport(r, pad, radius, vw, vh),
        primaryEl: match,
      };
    }
  }

  return { rect: null, primaryEl: null };
}

function clampRectToViewport(
  r: { left: number; top: number; width: number; height: number },
  pad: number,
  radius: number,
  vw: number,
  vh: number
): SpotlightRect {
  const left = Math.max(4, r.left - pad);
  const top = Math.max(4, r.top - pad);
  const right = Math.min(vw - 4, r.left + r.width + pad);
  const bottom = Math.min(vh - 4, r.top + r.height + pad);
  return {
    left,
    top,
    width: Math.max(24, right - left),
    height: Math.max(24, bottom - top),
    radius,
  };
}

interface OnboardingTourOverlayProps {
  bootDone?: boolean;
}

export const OnboardingTourOverlay: React.FC<OnboardingTourOverlayProps> = ({
  bootDone = true,
}) => {
  const {
    role,
    activeSection,
    authSession,
    appearance,
    onboarding,
    tourActive,
    welcomeBannerId,
    switchingTo3D,
    introStage,
    startLearnerTour,
    completeLearnerTour,
    skipLearnerTour,
  } = useMockStore();

  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [cardHeight, setCardHeight] = useState(296);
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
    activeSection !== 'home' &&
    !switchingTo3D &&
    introStage === null;

  // Auto-start once after boot loader, 3D loader, AND 15s welcome banner finish
  useEffect(() => {
    if (!bootDone || !isEligibleLearner || tourActive) return;
    if (welcomeBannerId !== null) return;
    if (onboarding?.hasCompletedLearnerTour) return;
    if (onboarding?.hintsEnabled === false) return;

    const timer = window.setTimeout(() => {
      const latest = useMockStore.getState();
      if (
        latest.role === 'learner' &&
        latest.authSession.isAuthenticated &&
        latest.activeSection !== 'home' &&
        !latest.switchingTo3D &&
        latest.introStage === null &&
        latest.welcomeBannerId === null &&
        !latest.onboarding?.hasCompletedLearnerTour &&
        latest.onboarding?.hintsEnabled !== false &&
        !latest.tourActive
      ) {
        latest.startLearnerTour();
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [
    bootDone,
    isEligibleLearner,
    welcomeBannerId,
    onboarding?.hasCompletedLearnerTour,
    onboarding?.hintsEnabled,
    tourActive,
    startLearnerTour,
  ]);

  // Reset to Step 1 and manage focus when tour opens/closes
  useEffect(() => {
    if (tourActive && isEligibleLearner) {
      if (!wasActiveRef.current) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        setStepIndex(0);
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
  }, [tourActive, isEligibleLearner]);

  // Keep keyboard focus on primary action when opening or advancing steps
  useEffect(() => {
    if (!tourActive || !isEligibleLearner) return;
    const id = window.setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(id);
  }, [tourActive, isEligibleLearner, stepIndex]);

  const currentStep = TOUR_STEPS[Math.min(stepIndex, TOUR_STEPS.length - 1)];

  const measureCurrentStep = useCallback(() => {
    if (!tourActive || !isEligibleLearner) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const { rect, primaryEl } = findTargetRect(currentStep);
    setSpotlight(rect);
    observedElRef.current = primaryEl;
    if (dialogRef.current) {
      const measured = Math.ceil(dialogRef.current.getBoundingClientRect().height);
      if (measured > 120) {
        setCardHeight(measured);
      }
    }
  }, [tourActive, isEligibleLearner, currentStep]);

  // Measure target rect synchronously before paint so title, cutout, ring, and card never lag a step behind
  useLayoutEffect(() => {
    if (!tourActive || !isEligibleLearner) return;

    // Gentle scrollIntoView if target is outside viewport
    const initial = findTargetRect(currentStep);
    if (initial.primaryEl) {
      const r = initial.primaryEl.getBoundingClientRect();
      const outOfView = r.bottom < 0 || r.top > window.innerHeight;
      if (outOfView) {
        initial.primaryEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    measureCurrentStep();
  }, [tourActive, isEligibleLearner, currentStep, measureCurrentStep]);

  // Keep spotlight synced on resize, scroll, ResizeObserver, and brief transition settle
  useEffect(() => {
    if (!tourActive || !isEligibleLearner) return;

    const raf1 = window.requestAnimationFrame(measureCurrentStep);
    const settleTimer = window.setTimeout(measureCurrentStep, 320);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureCurrentStep());
      if (observedElRef.current) {
        ro.observe(observedElRef.current);
      }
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
  }, [tourActive, isEligibleLearner, currentStep, measureCurrentStep]);

  // Capture-phase Escape dismissal + simple modal focus trap
  useEffect(() => {
    if (!tourActive || !isEligibleLearner) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        skipLearnerTour();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled'));
        if (focusables.length === 0) return;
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
  }, [tourActive, isEligibleLearner, skipLearnerTour]);

  if (!tourActive || !isEligibleLearner || typeof document === 'undefined') {
    return null;
  }

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const isMobile = viewport.w < 1024;
  const StepIcon = currentStep.icon;
  const descriptionText =
    isPwaMode && currentStep.pwaDescription
      ? currentStep.pwaDescription
      : isMobile && currentStep.mobileDescription
      ? currentStep.mobileDescription
      : currentStep.description;

  // Smart popover card positioning that stays cleanly inside the viewport
  const cardWidth = Math.min(340, viewport.w - 24);
  const safeCardHeight = Math.max(296, cardHeight);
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
    // Prefer below target; if near bottom (like Dr Who's-Who launcher), place above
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

    if (spaceRight >= cardWidth + gap + 12) {
      // To the right of spotlight (great for desktop sidebar)
      left = spotlight.left + spotlight.width + gap;
      top = Math.min(maxTop, Math.max(16, spotlight.top + 8));
    } else if (spaceBelow >= safeCardHeight + gap + 12) {
      // Below spotlight (great for top header badges)
      left = Math.min(
        viewport.w - cardWidth - 16,
        Math.max(16, spotlight.left + spotlight.width - cardWidth)
      );
      top = Math.min(maxTop, spotlight.top + spotlight.height + gap);
    } else if (spaceLeft >= cardWidth + gap + 12) {
      // To the left of spotlight (great for Dr Who's-Who corner launcher)
      left = spotlight.left - cardWidth - gap;
      top = Math.min(
        maxTop,
        Math.max(16, spotlight.top + spotlight.height - safeCardHeight)
      );
    } else if (spaceAbove >= safeCardHeight + gap + 12) {
      // Above spotlight
      left = Math.min(
        viewport.w - cardWidth - 16,
        Math.max(16, spotlight.left + spotlight.width / 2 - cardWidth / 2)
      );
      top = Math.max(16, Math.min(maxTop, spotlight.top - safeCardHeight - gap));
    }

    cardStyle = { width: cardWidth, left, top };
  }

  const maskId = 'cb-onboarding-spotlight-mask';

  return createPortal(
    <div className="no-print fixed inset-0 z-[60]" aria-live="polite">
      {/* Dimmed Backdrop with True Transparent SVG Spotlight Cutout */}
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

      {/* Compact Coach-Mark Card */}
      <div
        key={`card-${currentStep.id}`}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-tour-title"
        aria-describedby="onboarding-tour-desc"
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
        {/* Header Row */}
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
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={skipLearnerTour}
            aria-label="Close tour"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:opacity-80 focus:outline-none focus-visible:ring-2"
            style={{
              backgroundColor: activeTheme.tokens.surfaceAlt,
              color: activeTheme.tokens.textMuted,
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Plain Encouraging Copy */}
        <h2
          id="onboarding-tour-title"
          className="mt-3 font-display text-base font-bold leading-snug sm:text-lg"
          style={{ color: activeTheme.tokens.text }}
        >
          {currentStep.title}
        </h2>
        <p
          id="onboarding-tour-desc"
          className="mt-1.5 text-xs leading-relaxed sm:text-sm"
          style={{ color: activeTheme.tokens.textMuted }}
        >
          {descriptionText}
        </p>

        {/* Progress Dots */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((step, idx) => (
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
            onClick={skipLearnerTour}
            className="rounded-lg px-2 py-1 text-xs font-semibold underline-offset-2 transition hover:underline focus:outline-none focus-visible:ring-2"
            style={{ color: activeTheme.tokens.textMuted }}
          >
            Skip
          </button>
        </div>

        {/* Actions */}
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
                completeLearnerTour();
              } else {
                setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
            style={primaryBtnStyle}
          >
            <span>{isLast ? 'Got it' : 'Next'}</span>
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
