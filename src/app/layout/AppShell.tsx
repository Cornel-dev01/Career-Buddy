import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useMockStore } from '../../shared/store/mockStore';
import { computeStageUnlocks } from '../../shared/game/progressionEngine';
import { LockedZoneGate } from '../../shared/components/LockedZoneGate';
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
import { CharacterHubView } from '../../features/character';
import { ProfileView } from '../../features/profile';
import { DoctorInboxView } from '../../features/mentor';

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
    tourActive,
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
    if (!desktopSidebarOpen || autoCloseMinutes <= 0 || tourActive) return;
    const timerId = window.setTimeout(() => {
      setDesktopSidebarOpen(false);
    }, autoCloseMinutes * 60_000);
    return () => window.clearTimeout(timerId);
  }, [desktopSidebarOpen, autoCloseMinutes, sidebarActivityTick, tourActive]);

  useEffect(() => {
    if (tourActive) {
      setMobileNavOpen(false);
    }
  }, [tourActive]);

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
      <LockedZoneGate
        gate={gate}
        targetStage={targetStage}
        unlocks={unlocks}
        colorTheme={appearance?.colorTheme ?? 'ocean'}
        soundEnabled={rewards.soundEnabled ?? true}
        onNavigate={setActiveSection}
      />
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
      case 'inbox':
        return role === 'doctor' ? <DoctorInboxView /> : <OverviewView />;
      case 'character':
        return role === 'doctor' ? <ProfileView /> : <CharacterHubView />;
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

  const isDoctor = role === 'doctor';

  return (
    <div
      className={`${
        isDoctor ? '' : 'hud-grid-bg '
      }min-h-screen bg-[var(--cb-bg)] text-[var(--cb-text)]`}
    >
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
              <div className="flex shrink-0 items-center justify-between border-b border-[var(--cb-border)] bg-[var(--cb-surface)] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src="/logo/owl-doctor.svg"
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-lg border border-teal-200 bg-white object-contain dark:border-teal-500/40"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                      Career Buddy
                    </p>
                    <p className="text-[10px] text-[var(--cb-text-muted)]">
                      {isDoctor ? 'Mentor Portal menu' : 'Workspace menu'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] transition hover:text-[var(--cb-text)]"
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
