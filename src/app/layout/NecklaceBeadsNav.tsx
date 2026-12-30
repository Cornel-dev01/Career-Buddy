import React, { useEffect, useRef, useState } from 'react';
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

export const NecklaceBeadsNav: React.FC = () => {
  const {
    activeSection,
    setActiveSection,
    role,
    ecr,
    rewards,
    mentorRequests,
  } = useMockStore();

  const isDoctor = role === 'doctor';
  const soundEnabled = rewards.soundEnabled ?? true;
  const unlocks = computeStageUnlocks(ecr, rewards, role);

  const items = isDoctor ? DOCTOR_ITEMS : LEARNER_ITEMS;
  const pendingInboxCount = (mentorRequests ?? []).filter(
    (r) => r.status === 'pending' || r.status === 'in_conversation'
  ).length;

  const activeIdx = items.findIndex((item) => item.id === activeSection);
  const hasActive = activeIdx >= 0;

  const [pos, setPos] = useState<number>(hasActive ? activeIdx : 0);
  const [ms, setMs] = useState<number>(0);
  const posRef = useRef<number>(hasActive ? activeIdx : 0);
  const prevHasActiveRef = useRef<boolean>(hasActive);
  const prevRoleRef = useRef(role);

  useEffect(() => {
    if (!hasActive) {
      prevHasActiveRef.current = false;
      return;
    }

    // Snap immediately when switching roles or returning from a header-only view (Profile / Character Hub)
    if (prevRoleRef.current !== role || !prevHasActiveRef.current) {
      prevRoleRef.current = role;
      prevHasActiveRef.current = true;
      posRef.current = activeIdx;
      setPos(activeIdx);
      setMs(0);
      return;
    }

    const from = posRef.current;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced
      ? 0
      : isDoctor
      ? 200 + Math.abs(activeIdx - from) * 90
      : 260 + Math.abs(activeIdx - from) * 140;

    setMs(duration);

    let frame = 0;
    let start: number | undefined;

    const tick = (now: number) => {
      start ??= now;
      const k = duration ? Math.min(1, (now - start) / duration) : 1;
      const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      posRef.current = from + (activeIdx - from) * eased;
      setPos(posRef.current);
      if (k < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [activeIdx, hasActive, isDoctor, role]);

  const select = (id: NavSectionId) => {
    if (!isDoctor) {
      soundEngine.click(soundEnabled);
    }
    setActiveSection(id);
  };

  const n = items.length;
  const clampedTarget = hasActive ? activeIdx : pos;
  const stretch =
    hasActive && !isDoctor
      ? Math.min(0.3, Math.abs(clampedTarget - pos) * 0.45)
      : 0;
  // A small liquid droplet that trails the glowing gem as it glides
  const tail =
    pos -
    Math.sign(clampedTarget - pos) *
      Math.min(0.45, Math.abs(clampedTarget - pos));

  const mainGemStyle: React.CSSProperties = {
    left: `calc(${((pos + 0.5) * 100) / n}% - var(--cn-size) / 2)`,
    transform: `scale(${1 + stretch}, ${1 - stretch * 0.6})`,
  };

  const tailGemStyle: React.CSSProperties = {
    left: `calc(${((tail + 0.5) * 100) / n}% - var(--cn-tail) / 2)`,
    top: 'calc((var(--cn-size) - var(--cn-tail)) / 2)',
    width: 'var(--cn-tail)',
    height: 'var(--cn-tail)',
  };

  const navMarkup = (
    <nav
      data-tour="beads-nav"
      className={`no-print cn ${isDoctor ? 'cn--doctor' : ''}`}
      aria-label={isDoctor ? 'Mentor workspace navigation' : 'Career Quest navigation'}
      style={{ '--t': `${ms}ms` } as React.CSSProperties}
    >
      <div className="cn-row">
        {hasActive && !isDoctor && (
          <div className="cn-gem" style={tailGemStyle} aria-hidden="true" />
        )}
        {hasActive && (
          <div className="cn-gem" style={mainGemStyle} aria-hidden="true">
            {!isDoctor && <span className="cn-ripple" key={activeIdx} />}
          </div>
        )}

        {items.map(({ id, stageId, label, fullLabel, Icon }, i) => {
          const stageGate = stageId ? unlocks.stages[stageId] : undefined;
          const unlocked = isDoctor || !stageGate || stageGate.unlocked;
          const done = Boolean(!isDoctor && stageGate && stageGate.completed);
          const near = hasActive ? Math.max(0, 1 - Math.abs(pos - i)) : 0;
          const fill = hasActive ? Math.min(1, Math.max(0, pos - i)) : 0;

          return (
            <button
              key={id}
              type="button"
              className={`cn-item ${!unlocked ? 'cn-item--locked' : ''}`}
              aria-current={i === activeIdx ? 'page' : undefined}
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
                  <g style={{ clipPath: `inset(0 ${100 - fill * 100}% 0 0)` }}>
                    <path d={BRIDGE} fill="var(--cn-bridge-fill)" />
                  </g>
                  <path d={TOP} stroke="var(--cn-bridge-highlight)" strokeWidth="1.5" />
                </svg>
              )}

              <span
                className="cn-bead"
                style={{ '--s': 1 + near * 0.12 } as React.CSSProperties}
              >
                <span
                  className="cn-icon"
                  style={{
                    color:
                      near > 0.6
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
                  <span className="cn-count" aria-label={`${pendingInboxCount} open requests`}>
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
};
