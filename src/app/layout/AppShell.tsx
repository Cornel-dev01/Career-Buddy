import React, {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useMockStore } from '../../shared/store/mockStore';
import { usePwa } from '../../shared/pwa';
import { computeStageUnlocks } from '../../shared/game/progressionEngine';
import { LockedZoneGate } from '../../shared/components/LockedZoneGate';
import type { ECRStageId } from '../../shared/types/ecr';
import { buildAppPath, parseAppPath } from '../router';
import { TopHeader } from './TopHeader';
import { SidebarNav } from './SidebarNav';
import { NecklaceBeadsNav } from './NecklaceBeadsNav';
import { PwaCaseloadBar } from './PwaCaseloadBar';
import { PwaLoginView } from '../../features/home/components/PwaLoginView';
import { OverviewView } from '../../features/overview';

// Lazy-load secondary views so initial mobile JS bundle stays lean and startup is fast
const loadHomePage = () =>
  import('../../features/home/components/HomePage').then((m) => ({
    default: m.HomePage,
  }));
const loadDiscoveryView = () =>
  import('../../features/discovery').then((m) => ({ default: m.DiscoveryView }));
const loadDiagnosisView = () =>
  import('../../features/diagnosis').then((m) => ({ default: m.DiagnosisView }));
const loadCurriculumView = () =>
  import('../../features/curriculum').then((m) => ({
    default: m.CurriculumView,
  }));
const loadCheckinsView = () =>
  import('../../features/checkins').then((m) => ({ default: m.CheckinsView }));
const loadGraduationView = () =>
  import('../../features/toolkit').then((m) => ({ default: m.GraduationView }));
const loadCharacterHubView = () =>
  import('../../features/character').then((m) => ({
    default: m.CharacterHubView,
  }));
const loadProfileView = () =>
  import('../../features/profile').then((m) => ({ default: m.ProfileView }));
const loadDoctorInboxView = () =>
  import('../../features/mentor').then((m) => ({ default: m.DoctorInboxView }));

const HomePage = React.lazy(loadHomePage);
const DiscoveryView = React.lazy(loadDiscoveryView);
const DiagnosisView = React.lazy(loadDiagnosisView);
const CurriculumView = React.lazy(loadCurriculumView);
const CheckinsView = React.lazy(loadCheckinsView);
const GraduationView = React.lazy(loadGraduationView);
const CharacterHubView = React.lazy(loadCharacterHubView);
const ProfileView = React.lazy(loadProfileView);
const DoctorInboxView = React.lazy(loadDoctorInboxView);

const SectionSkeleton: React.FC = () => (
  <div className="space-y-4 py-2" aria-busy="true" aria-label="Loading section">
    <div className="h-32 w-full animate-pulse rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/80" />
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="h-28 animate-pulse rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/70" />
      <div className="h-28 animate-pulse rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)]/70" />
    </div>
  </div>
);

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
  } = useMockStore(
    useShallow((s) => ({
      activeSection: s.activeSection,
      role: s.role,
      ecr: s.ecr,
      rewards: s.rewards,
      authSession: s.authSession,
      appearance: s.appearance,
      tourActive: s.tourActive,
      setRole: s.setRole,
      setActiveSection: s.setActiveSection,
    }))
  );

  const previousSection = useRef(activeSection);
  const navigatingFromPopstate = useRef(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [sidebarActivityTick, setSidebarActivityTick] = useState(0);
  const [routeReady, setRouteReady] = useState(false);

  const { isPwaMode } = usePwa();
  const autoCloseMinutes = appearance?.sidebarAutoCloseMinutes ?? 5;
  const unlocks = useMemo(
    () => computeStageUnlocks(ecr, rewards, role),
    [ecr, rewards, role]
  );

  // Warm lazy section chunks during browser idle time after sign-in so bottom nav taps feel instant
  useEffect(() => {
    if (!authSession.isAuthenticated) return;
    const loaders =
      role === 'doctor'
        ? [
            loadDoctorInboxView,
            loadDiscoveryView,
            loadDiagnosisView,
            loadCurriculumView,
            loadCheckinsView,
            loadGraduationView,
            loadProfileView,
          ]
        : [
            loadDiscoveryView,
            loadDiagnosisView,
            loadCurriculumView,
            loadCheckinsView,
            loadGraduationView,
            loadCharacterHubView,
            loadProfileView,
          ];

    let cancelled = false;
    let idx = 0;

    const scheduleNext = () => {
      if (cancelled || idx >= loaders.length) return;
      const run = () => {
        if (cancelled) return;
        const loader = loaders[idx++];
        loader?.().catch(() => {});
        scheduleNext();
      };
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(run, { timeout: 2500 });
      } else {
        window.setTimeout(run, 450);
      }
    };

    const startTimer = window.setTimeout(scheduleNext, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
    };
  }, [authSession.isAuthenticated, role]);

  useEffect(() => {
    if (isPwaMode || !desktopSidebarOpen || autoCloseMinutes <= 0 || tourActive) return;
    const timerId = window.setTimeout(() => {
      setDesktopSidebarOpen(false);
    }, autoCloseMinutes * 60_000);
    return () => window.clearTimeout(timerId);
  }, [isPwaMode, desktopSidebarOpen, autoCloseMinutes, sidebarActivityTick, tourActive]);

  useEffect(() => {
    if (tourActive || isPwaMode) {
      setMobileNavOpen(false);
    }
  }, [tourActive, isPwaMode]);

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

  // Keep browser URL synced with active role + section (preserving Back/Forward history).
  // In mobile app mode, leaving the login landing page ('/') replaces history so Android Back
  // does not unexpectedly return signed-in users to PwaLoginView.
  useEffect(() => {
    if (!routeReady) return;
    const targetPath = buildAppPath(role, activeSection);
    if (window.location.pathname !== targetPath) {
      const leavingPwaLogin =
        isPwaMode &&
        window.location.pathname === '/' &&
        activeSection !== 'home' &&
        authSession.isAuthenticated;
      if (navigatingFromPopstate.current || leavingPwaLogin) {
        navigatingFromPopstate.current = false;
        window.history.replaceState(null, '', targetPath);
      } else {
        window.history.pushState(null, '', targetPath);
      }
    } else {
      navigatingFromPopstate.current = false;
    }
  }, [role, activeSection, routeReady, isPwaMode, authSession.isAuthenticated]);

  // Auth Guard: unauthenticated or root '/' lands on PwaLoginView (mobile app) or HomePage (web)
  if (activeSection === 'home' || !authSession.isAuthenticated) {
    if (isPwaMode) {
      return <PwaLoginView />;
    }
    return (
      <Suspense fallback={<div className="min-h-[100dvh] bg-[var(--cb-bg)]" />}>
        <HomePage />
      </Suspense>
    );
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
      }cb-page-root min-h-[100dvh] overflow-x-clip bg-[var(--cb-bg)] text-[var(--cb-text)]`}
    >
      <TopHeader
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
      />

      {isPwaMode && <PwaCaseloadBar />}

      <div className="flex w-full">
        {/* Collapsible Desktop Sidebar (Omitted in Mobile App mode) */}
        {!isPwaMode && (
          <div
            onMouseEnter={bumpSidebarActivity}
            onClick={bumpSidebarActivity}
            onFocusCapture={bumpSidebarActivity}
            className={`no-print relative hidden shrink-0 border-r border-[var(--cb-border)] bg-[var(--cb-surface-alt)] transition-[width] duration-300 ease-in-out lg:block ${
              desktopSidebarOpen ? 'w-72' : 'w-[76px]'
            }`}
          >
            <div className="sticky top-[68px] flex h-[calc(100dvh-68px)] flex-col">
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
        )}

        {/* Mobile Drawer (Omitted in Mobile App mode) */}
        {!isPwaMode && mobileNavOpen && (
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
        <main
          className={`min-w-0 flex-1 px-3.5 pt-4 transition-all duration-300 sm:px-6 sm:pt-5 lg:px-8 xl:px-10 ${
            isPwaMode
              ? 'pb-[calc(7.5rem+env(safe-area-inset-bottom))]'
              : 'pb-24 sm:pb-28'
          }`}
        >
          <div className="mx-auto w-full max-w-[1680px]">
            <Suspense fallback={<SectionSkeleton />}>
              {renderSection()}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Floating Bottom Navigation (Mobile App mode) */}
      {isPwaMode && <NecklaceBeadsNav />}
    </div>
  );
};
