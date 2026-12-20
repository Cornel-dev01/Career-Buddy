import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Lock, Sparkles, X } from 'lucide-react';
import { useMockStore } from '../../shared/store/mockStore';
import { computeStageUnlocks } from '../../shared/game/progressionEngine';
import type { ECRStageId } from '../../shared/types/ecr';
import { buildAppPath, parseAppPath } from '../router';
import { TopHeader } from './TopHeader';
import { SidebarNav } from './SidebarNav';
import { HomePage } from '../../features/home';
import { OverviewView } from '../../features/overview';
import { DiscoveryView } from '../../features/discovery';
import { DiagnosisView } from '../../features/diagnosis';
import { CurriculumView } from '../../features/curriculum';
import { CheckinsView } from '../../features/checkins';
import { GraduationView } from '../../features/toolkit';
import { ProfileView } from '../../features/profile';

const STAGE_IDS = new Set<string>([
  'discovery',
  'diagnosis',
  'curriculum',
  'checkins',
  'graduation',
]);

export const AppShell: React.FC = () => {
  const {
    activeSection,
    role,
    ecr,
    rewards,
    authSession,
    appearance,
    setRole,
    setActiveSection,
  } = useMockStore();
  const previousSection = useRef(activeSection);
  const navigatingFromPopstate = useRef(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [sidebarActivityTick, setSidebarActivityTick] = useState(0);
  const [routeReady, setRouteReady] = useState(false);

  const autoCloseMinutes = appearance?.sidebarAutoCloseMinutes ?? 5;
  const unlocks = computeStageUnlocks(ecr, rewards, role);

  useEffect(() => {
    if (!desktopSidebarOpen || autoCloseMinutes <= 0) return;
    const timerId = window.setTimeout(() => {
      setDesktopSidebarOpen(false);
    }, autoCloseMinutes * 60_000);
    return () => window.clearTimeout(timerId);
  }, [desktopSidebarOpen, autoCloseMinutes, sidebarActivityTick]);

  const bumpSidebarActivity = () => {
    if (desktopSidebarOpen && autoCloseMinutes > 0) {
      setSidebarActivityTick((tick) => tick + 1);
    }
  };

  useLayoutEffect(() => {
    if (previousSection.current !== activeSection) {
      window.scrollTo(0, 0);
      previousSection.current = activeSection;
    }
  }, [activeSection]);

  // Hydrate role & section from URL on load and browser history navigation
  useEffect(() => {
    const applyLocation = (fromPop: boolean) => {
      navigatingFromPopstate.current = fromPop;
      const parsed = parseAppPath(window.location.pathname);
      if (parsed.role) setRole(parsed.role);
      if (parsed.section) setActiveSection(parsed.section);
    };

    applyLocation(false);
    setRouteReady(true);

    const onPop = () => applyLocation(true);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [setRole, setActiveSection]);

  // Keep browser URL synced with active role + section (preserving Back/Forward history)
  useEffect(() => {
    if (!routeReady) return;
    const targetPath = buildAppPath(role, activeSection);
    if (window.location.pathname !== targetPath) {
      if (navigatingFromPopstate.current) {
        navigatingFromPopstate.current = false;
        window.history.replaceState(null, '', targetPath);
      } else {
        window.history.pushState(null, '', targetPath);
      }
    } else {
      navigatingFromPopstate.current = false;
    }
  }, [role, activeSection, routeReady]);

  // Auth Guard: unauthenticated deep-links land cleanly on Home / Character Creation
  if (activeSection === 'home' || !authSession.isAuthenticated) {
    return <HomePage />;
  }

  const renderLockedZoneGate = (stageId: ECRStageId) => {
    const gate = unlocks.stages[stageId];
    const targetStage =
      gate.unlockTargetSection !== 'overview' &&
      STAGE_IDS.has(gate.unlockTargetSection)
        ? unlocks.stages[gate.unlockTargetSection as ECRStageId]
        : null;

    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-teal-300/60 bg-teal-50 text-teal-700 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300">
          <Lock className="h-8 w-8" />
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-game text-xs font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
          <Sparkles className="h-3.5 w-3.5" />
          {gate.zoneName} · Coming Up Next
        </span>
        <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
          Unlock {gate.shortLabel} on Your Quest!
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
          {gate.reason}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setActiveSection(gate.unlockTargetSection)}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 font-game text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-teal-700"
          >
            <span>
              Go to {targetStage ? targetStage.shortLabel : 'My Active Quest'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('overview')}
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-3 font-game text-xs font-bold uppercase tracking-wider text-slate-700 transition hover:bg-[var(--cb-surface)]"
          >
            Back to World Map
          </button>
        </div>
      </section>
    );
  };

  const renderSection = () => {
    if (
      role === 'learner' &&
      STAGE_IDS.has(activeSection) &&
      !unlocks.stages[activeSection as ECRStageId].unlocked
    ) {
      return renderLockedZoneGate(activeSection as ECRStageId);
    }

    switch (activeSection) {
      case 'overview':
        return <OverviewView />;
      case 'profile':
        return <ProfileView />;
      case 'discovery':
        return <DiscoveryView />;
      case 'diagnosis':
        return <DiagnosisView />;
      case 'curriculum':
        return <CurriculumView />;
      case 'checkins':
        return <CheckinsView />;
      case 'graduation':
        return <GraduationView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="hud-grid-bg min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)]">
      <TopHeader
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
      />

      <div className="flex w-full">
        {/* Collapsible Desktop Sidebar (Full ↔ Compact Icon Rail) */}
        <div
          onMouseEnter={bumpSidebarActivity}
          onClick={bumpSidebarActivity}
          onFocusCapture={bumpSidebarActivity}
          className={`no-print relative hidden shrink-0 border-r border-[var(--cb-border)] bg-[var(--cb-surface-alt)] transition-[width] duration-300 ease-in-out lg:block ${
            desktopSidebarOpen ? 'w-72' : 'w-[76px]'
          }`}
        >
          <div className="sticky top-[68px] flex h-[calc(100vh-68px)] flex-col">
            {/* Half-Circle Edge Pull Tab */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDesktopSidebarOpen((prev) => !prev);
              }}
              aria-label={desktopSidebarOpen ? 'Collapse sidebar to icons' : 'Expand sidebar'}
              aria-expanded={desktopSidebarOpen}
              title={desktopSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="absolute -right-[22px] top-6 z-20 flex h-11 w-[22px] items-center justify-center rounded-r-full border border-l-0 border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] shadow-sm transition hover:border-teal-400 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-500/20 dark:hover:text-teal-300"
            >
              {desktopSidebarOpen ? (
                <ChevronLeft className="h-3.5 w-3.5 -ml-0.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 -ml-0.5" />
              )}
            </button>

            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              <SidebarNav collapsed={!desktopSidebarOpen} />
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="no-print fixed inset-0 z-40 flex lg:hidden">
            <button
              type="button"
              aria-label="Close navigation menu"
              className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--cb-border)] bg-[var(--cb-surface-alt)] shadow-xl">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src="/logo/owl-doctor.svg"
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-lg border border-teal-200 bg-white object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-slate-900">
                      Career Buddy
                    </p>
                    <p className="text-[10px] text-slate-500">Workspace menu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <SidebarNav onSelectSection={() => setMobileNavOpen(false)} />
              </div>
            </div>
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 px-4 pt-5 pb-24 transition-all duration-300 sm:px-6 sm:pb-28 lg:px-8 xl:px-10">
          <div className="mx-auto w-full max-w-[1680px]">
            {renderSection()}
          </div>
        </main>
      </div>
    </div>
  );
};
