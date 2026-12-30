import React, {
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  BookOpenCheck,
  CalendarClock,
  Check,
  Compass,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  Lock,
  Map as MapIcon,
} from 'lucide-react';
import { computeStageUnlocks } from '../../shared/game/progressionEngine';
import { useMockStore } from '../../shared/store/mockStore';
import type { ECRStageId, NavSectionId } from '../../shared/types/ecr';
import { soundEngine } from '../../shared/utils/soundEngine';
import './NecklaceBeadsNav.css';

interface ChainNavItem {
  id: NavSectionId;
  stageId?: ECRStageId;
  label: string;
  fullLabel: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}

const LEARNER_ITEMS: ChainNavItem[] = [
  { id: 'overview', label: 'Map', fullLabel: 'My World Map', Icon: MapIcon },
  {
    id: 'discovery',
    stageId: 'discovery',
    label: 'Me',
    fullLabel: 'About Me',
    Icon: HeartPulse,
  },
  {
    id: 'diagnosis',
    stageId: 'diagnosis',
    label: 'Explore',
    fullLabel: 'Career Explorer',
    Icon: Compass,
  },
  {
    id: 'curriculum',
    stageId: 'curriculum',
    label: 'Plan',
    fullLabel: 'My Learning Plan',
    Icon: BookOpenCheck,
  },
  {
    id: 'checkins',
    stageId: 'checkins',
    label: 'Mentor',
    fullLabel: 'Mentor Check-In',
    Icon: CalendarClock,
  },
  {
    id: 'graduation',
    stageId: 'graduation',
    label: 'Trophies',
    fullLabel: 'Trophy Case',
    Icon: Award,
  },
];

const DOCTOR_ITEMS: ChainNavItem[] = [
  {
    id: 'overview',
    label: 'Dash',
    fullLabel: 'Mentor Dashboard',
    Icon: LayoutDashboard,
  },
  {
    id: 'inbox',
    label: 'Inbox',
    fullLabel: 'Human Mentor Inbox',
    Icon: Inbox,
  },
  {
    id: 'discovery',
    stageId: 'discovery',
    label: 'Intake',
    fullLabel: 'Discovery & Intake',
    Icon: HeartPulse,
  },
  {
    id: 'diagnosis',
    stageId: 'diagnosis',
    label: 'Paths',
    fullLabel: 'Career Prescriptions',
    Icon: Compass,
  },
  {
    id: 'curriculum',
    stageId: 'curriculum',
    label: 'Plan',
    fullLabel: 'Learning Plan',
    Icon: BookOpenCheck,
  },
  {
    id: 'checkins',
    stageId: 'checkins',
    label: 'Notes',
    fullLabel: 'Check-Ins & Notes',
    Icon: CalendarClock,
  },
  {
    id: 'graduation',
    stageId: 'graduation',
    label: 'CV',
    fullLabel: 'Outcomes & CV',
    Icon: Award,
  },
];

// Bridge between two beads: top and bottom edges curve in to a narrow middle
const TOP = 'M0 6 H34 Q50 18 66 6 H100';
const BRIDGE = `${TOP} V34 H66 Q50 22 34 34 H0 Z`;

export const NecklaceBeadsNav: React.FC = React.memo(() => {
  // Granular selectors so unrelated store updates never re-render the bottom nav
  const activeSection = useMockStore((s) => s.activeSection);
  const setActiveSection = useMockStore((s) => s.setActiveSection);
  const role = useMockStore((s) => s.role);
  const ecr = useMockStore((s) => s.ecr);
  const rewards = useMockStore((s) => s.rewards);
  const mentorRequests = useMockStore((s) => s.mentorRequests);

  const isDoctor = role === 'doctor';
  const soundEnabled = rewards.soundEnabled ?? true;

  // Optimistic local target so the liquid gem glides immediately on tap (frame 0)
  // while startTransition lets the next view render without blocking the animation.
  const [optimisticSection, setOptimisticSection] =
    useState<NavSectionId>(activeSection);

  useEffect(() => {
    setOptimisticSection(activeSection);
  }, [activeSection]);

  const unlocks = useMemo(
    () => computeStageUnlocks(ecr, rewards, role),
    [ecr, rewards, role]
  );

  const items = isDoctor ? DOCTOR_ITEMS : LEARNER_ITEMS;
  const n = items.length;

  const pendingInboxCount = useMemo(
    () =>
      (mentorRequests ?? []).filter(
        (r) => r.status === 'pending' || r.status === 'in_conversation'
      ).length,
    [mentorRequests]
  );

  const itemStates = useMemo(
    () =>
      items.map((item) => {
        const stageGate = item.stageId ? unlocks.stages[item.stageId] : undefined;
        const unlocked = isDoctor || !stageGate || stageGate.unlocked;
        const done = Boolean(!isDoctor && stageGate && stageGate.completed);
        return { stageGate, unlocked, done };
      }),
    [items, unlocks, isDoctor]
  );

  const activeIdx = items.findIndex((item) => item.id === optimisticSection);
  const hasActive = activeIdx >= 0;

  // Direct DOM refs — drives the entire 60fps liquid glide with ZERO React re-renders
  // and GPU-only transform: translate3d(...) (zero layout thrash!).
  const navRef = useRef<HTMLElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const gemRef = useRef<HTMLDivElement | null>(null);
  const tailRef = useRef<HTMLDivElement | null>(null);
  const rippleRef = useRef<HTMLSpanElement | null>(null);
  const beadRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const iconRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const bridgeFillRefs = useRef<(SVGGElement | null)[]>([]);

  const posRef = useRef<number>(hasActive ? activeIdx : 0);
  const targetRef = useRef<number>(hasActive ? activeIdx : 0);
  const hasActiveRef = useRef<boolean>(hasActive);
  const prevHasActiveRef = useRef<boolean>(hasActive);
  const prevRoleRef = useRef(role);
  const metricsRef = useRef({ rowWidth: 0, gemSize: 40, tailSize: 18 });
  const itemStatesRef = useRef(itemStates);
  itemStatesRef.current = itemStates;
  hasActiveRef.current = hasActive;

  const measureMetrics = useCallback(() => {
    const row = rowRef.current;
    const nav = navRef.current;
    if (!row || !nav) return;
    const rowWidth = row.clientWidth;
    const cs = window.getComputedStyle(nav);
    const gemSize = Number.parseFloat(cs.getPropertyValue('--cn-size')) || 40;
    const tailSize = Number.parseFloat(cs.getPropertyValue('--cn-tail')) || 18;
    metricsRef.current = { rowWidth, gemSize, tailSize };
  }, []);

  const applyFrameToDom = useCallback(
    (p: number, target: number, visible: boolean) => {
      const { rowWidth, gemSize, tailSize } = metricsRef.current;
      const cellW = n > 0 ? rowWidth / n : 0;

      const gemEl = gemRef.current;
      const tailEl = tailRef.current;

      if (!visible || cellW <= 0) {
        if (gemEl) gemEl.style.opacity = '0';
        if (tailEl) tailEl.style.opacity = '0';
      } else {
        const stretch = !isDoctor
          ? Math.min(0.28, Math.abs(target - p) * 0.42)
          : 0;
        const gemX = (p + 0.5) * cellW - gemSize / 2;
        if (gemEl) {
          gemEl.style.opacity = '1';
          gemEl.style.transform = `translate3d(${gemX.toFixed(2)}px, 0, 0) scale(${(
            1 + stretch
          ).toFixed(3)}, ${(1 - stretch * 0.58).toFixed(3)})`;
        }

        if (tailEl && !isDoctor) {
          const dist = Math.abs(target - p);
          const tail = p - Math.sign(target - p) * Math.min(0.45, dist);
          const tailX = (tail + 0.5) * cellW - tailSize / 2;
          const tailY = (gemSize - tailSize) / 2;
          tailEl.style.opacity = dist > 0.02 ? '1' : '0';
          tailEl.style.transform = `translate3d(${tailX.toFixed(2)}px, ${tailY.toFixed(
            2
          )}px, 0)`;
        }
      }

      const states = itemStatesRef.current;
      for (let i = 0; i < n; i++) {
        const near = visible ? Math.max(0, 1 - Math.abs(p - i)) : 0;
        const fill = visible ? Math.min(1, Math.max(0, p - i)) : 0;
        const unlocked = states[i]?.unlocked ?? true;

        const beadEl = beadRefs.current[i];
        if (beadEl) {
          beadEl.style.setProperty('--s', (1 + near * 0.12).toFixed(3));
        }

        const iconEl = iconRefs.current[i];
        if (iconEl) {
          iconEl.style.color =
            near > 0.6
              ? 'var(--cn-icon-active)'
              : !unlocked
              ? 'var(--cn-icon-locked)'
              : 'var(--cn-icon-idle)';
        }

        if (i < n - 1) {
          const bridgeEl = bridgeFillRefs.current[i];
          if (bridgeEl) {
            bridgeEl.style.clipPath = `inset(0 ${(100 - fill * 100).toFixed(1)}% 0 0)`;
          }
        }
      }
    },
    [n, isDoctor]
  );

  // Keep pixel metrics synced on mount & resize (e.g. phone rotation)
  useLayoutEffect(() => {
    measureMetrics();
    applyFrameToDom(posRef.current, targetRef.current, hasActiveRef.current);

    const row = rowRef.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      measureMetrics();
      applyFrameToDom(posRef.current, targetRef.current, hasActiveRef.current);
    });
    ro.observe(row);
    return () => ro.disconnect();
  }, [measureMetrics, applyFrameToDom, role]);

  // Animate liquid gem directly via rAF + DOM refs (0 React re-renders per frame)
  useEffect(() => {
    measureMetrics();

    if (!hasActive) {
      prevHasActiveRef.current = false;
      applyFrameToDom(posRef.current, posRef.current, false);
      return;
    }

    targetRef.current = activeIdx;

    // Snap immediately when switching roles or returning from Profile / Character Hub
    if (prevRoleRef.current !== role || !prevHasActiveRef.current) {
      prevRoleRef.current = role;
      prevHasActiveRef.current = true;
      posRef.current = activeIdx;
      applyFrameToDom(activeIdx, activeIdx, true);
      return;
    }

    const from = posRef.current;
    const dist = Math.abs(activeIdx - from);
    if (dist < 0.001) {
      applyFrameToDom(activeIdx, activeIdx, true);
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced
      ? 0
      : isDoctor
      ? 180 + dist * 75
      : 220 + dist * 110;

    // Restart landing ripple cleanly without re-rendering React
    const navEl = navRef.current;
    const rippleEl = rippleRef.current;
    if (navEl && rippleEl && !isDoctor && !reduced) {
      navEl.style.setProperty('--t', `${Math.round(duration)}ms`);
      rippleEl.classList.remove('cn-ripple--play');
      // Force single class restart
      void rippleEl.offsetWidth;
      rippleEl.classList.add('cn-ripple--play');
    }

    let frame = 0;
    let start: number | undefined;

    const tick = (now: number) => {
      start ??= now;
      const k = duration ? Math.min(1, (now - start) / duration) : 1;
      const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      const currentPos = from + (activeIdx - from) * eased;
      posRef.current = currentPos;
      applyFrameToDom(currentPos, activeIdx, true);
      if (k < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [activeIdx, hasActive, isDoctor, role, measureMetrics, applyFrameToDom]);

  const select = (id: NavSectionId) => {
    if (id === optimisticSection && id === activeSection) return;
    // Immediate optimistic nav glide on frame 0; non-blocking transition for the next view
    setOptimisticSection(id);
    startTransition(() => {
      setActiveSection(id);
    });
    // Defer Web Audio click by one macrotask so initial AudioContext creation never stalls frame 0
    if (!isDoctor && soundEnabled) {
      window.setTimeout(() => soundEngine.click(true), 0);
    }
  };

  const navMarkup = (
    <nav
      ref={navRef}
      data-tour="beads-nav"
      className={`no-print cn ${isDoctor ? 'cn--doctor' : ''}`}
      aria-label={isDoctor ? 'Mentor workspace navigation' : 'Career Quest navigation'}
    >
      <div ref={rowRef} className="cn-row">
        {!isDoctor && (
          <div
            ref={tailRef}
            className="cn-gem cn-gem--tail"
            style={{ opacity: 0 }}
            aria-hidden="true"
          />
        )}
        <div
          ref={gemRef}
          className="cn-gem"
          style={{ opacity: hasActive ? 1 : 0 }}
          aria-hidden="true"
        >
          {!isDoctor && <span ref={rippleRef} className="cn-ripple" />}
        </div>

        {items.map(({ id, label, fullLabel, Icon }, i) => {
          const { stageGate, unlocked, done } = itemStates[i];
          const isCurrent = i === activeIdx;

          return (
            <button
              key={id}
              type="button"
              className={`cn-item ${!unlocked ? 'cn-item--locked' : ''}`}
              aria-current={isCurrent ? 'page' : undefined}
              aria-label={
                unlocked
                  ? fullLabel
                  : `${fullLabel} (Locked: ${stageGate?.reason ?? ''})`
              }
              title={
                unlocked
                  ? fullLabel
                  : `${fullLabel} — ${stageGate?.reason ?? 'Locked'}`
              }
              onClick={() => select(id)}
            >
              {i < n - 1 && (
                <svg
                  className="cn-link"
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={BRIDGE} fill="var(--cn-bridge-idle)" />
                  <g
                    ref={(el) => {
                      bridgeFillRefs.current[i] = el;
                    }}
                    style={{ clipPath: 'inset(0 100% 0 0)' }}
                  >
                    <path d={BRIDGE} fill="var(--cn-bridge-fill)" />
                  </g>
                  <path
                    d={TOP}
                    stroke="var(--cn-bridge-highlight)"
                    strokeWidth="1.5"
                  />
                </svg>
              )}

              <span
                ref={(el) => {
                  beadRefs.current[i] = el;
                }}
                className="cn-bead"
                style={{ '--s': isCurrent ? 1.12 : 1 } as React.CSSProperties}
              >
                <span
                  ref={(el) => {
                    iconRefs.current[i] = el;
                  }}
                  className="cn-icon"
                  style={{
                    color: isCurrent
                      ? 'var(--cn-icon-active)'
                      : !unlocked
                      ? 'var(--cn-icon-locked)'
                      : 'var(--cn-icon-idle)',
                  }}
                >
                  <Icon size={isDoctor ? 17 : 19} />
                </span>

                {done && (
                  <span className="cn-done" aria-label="completed">
                    <Check size={9} strokeWidth={4} />
                  </span>
                )}

                {!unlocked && (
                  <span className="cn-lock" aria-hidden="true">
                    <Lock size={8} strokeWidth={3} />
                  </span>
                )}

                {isDoctor && id === 'inbox' && pendingInboxCount > 0 && (
                  <span
                    className="cn-count"
                    aria-label={`${pendingInboxCount} open requests`}
                  >
                    {pendingInboxCount}
                  </span>
                )}
              </span>

              <span className="cn-label">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );

  if (typeof document === 'undefined') {
    return navMarkup;
  }

  return createPortal(navMarkup, document.body);
});
