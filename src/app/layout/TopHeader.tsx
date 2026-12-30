import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useShallow } from 'zustand/react/shallow';
import {
  RotateCcw,
  Menu,
  X,
  Check,
  ShieldCheck,
  Home,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Volume2,
  VolumeX,
  Coins,
  Compass,
  Download,
  LogOut,
  Palette,
  Smartphone,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { getLevelProgress, useMockStore } from '../../shared/store/mockStore';
import { usePwa } from '../../shared/pwa';
import { MomentumCelebrationToast } from '../../shared/components/MomentumCelebrationToast';
import { COLOR_THEMES, getColorTheme } from '../../shared/theme/themes';
import type { SidebarAutoCloseMinutes } from '../../shared/types/ecr';

const SIDEBAR_TIMER_OPTIONS: { value: SidebarAutoCloseMinutes; label: string }[] = [
  { value: 0, label: 'Off' },
  { value: 3, label: '3m' },
  { value: 5, label: '5m' },
  { value: 8, label: '8m' },
];

interface TopHeaderProps {
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  mobileNavOpen,
  onToggleMobileNav,
}) => {
  const {
    role,
    activeSection,
    setActiveSection,
    ecr,
    mentorProfile,
    rewards,
    appearance,
    welcomeBannerId,
    tourActive,
    dismissWelcomeBanner,
    startLearnerTour,
    replayLearnerTour,
    logoutToHome,
    resetDemoData,
    toggleSound,
    toggleReducedMotion3D,
    setColorTheme,
    toggleDarkTheme,
    setSidebarAutoCloseMinutes,
  } = useMockStore(
    useShallow((s) => ({
      role: s.role,
      activeSection: s.activeSection,
      setActiveSection: s.setActiveSection,
      ecr: s.ecr,
      mentorProfile: s.mentorProfile,
      rewards: s.rewards,
      appearance: s.appearance,
      welcomeBannerId: s.welcomeBannerId,
      tourActive: s.tourActive,
      dismissWelcomeBanner: s.dismissWelcomeBanner,
      startLearnerTour: s.startLearnerTour,
      replayLearnerTour: s.replayLearnerTour,
      logoutToHome: s.logoutToHome,
      resetDemoData: s.resetDemoData,
      toggleSound: s.toggleSound,
      toggleReducedMotion3D: s.toggleReducedMotion3D,
      setColorTheme: s.setColorTheme,
      toggleDarkTheme: s.toggleDarkTheme,
      setSidebarAutoCloseMinutes: s.setSidebarAutoCloseMinutes,
    }))
  );
  const {
    isPwaMode,
    isStandalonePwa,
    isPwaPreview,
    requestInstallOrGuide,
    setPwaPreview,
  } = usePwa();
  const isDoctor = role === 'doctor';
  const activeTheme = getColorTheme(appearance?.colorTheme);
  const isDarkMode = activeTheme.isDark;
  const sidebarAutoCloseMinutes = appearance?.sidebarAutoCloseMinutes ?? 5;
  const levelInfo = getLevelProgress(rewards.totalPoints);
  const soundEnabled = rewards.soundEnabled ?? true;
  const reducedMotion3D = rewards.reducedMotion3D ?? false;
  const [justReset, setJustReset] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bannerLeaving, setBannerLeaving] = useState(false);
  const [popoverCoords, setPopoverCoords] = useState<{ top: number; right: number }>({
    top: 64,
    right: 12,
  });
  const settingsContainerRef = useRef<HTMLDivElement | null>(null);
  const settingsPopoverRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!settingsOpen) return;
    const syncPosition = () => {
      const btnRect = settingsContainerRef.current?.getBoundingClientRect();
      if (!btnRect) return;
      const vw = window.innerWidth;
      const top = Math.round(btnRect.bottom + 8);
      const right =
        vw < 640 ? 12 : Math.max(12, Math.round(vw - btnRect.right));
      setPopoverCoords({ top, right });
    };
    syncPosition();
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);
    return () => {
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      const inTrigger = settingsContainerRef.current?.contains(target);
      const inPopover = settingsPopoverRef.current?.contains(target);
      if (!inTrigger && !inPopover) {
        setSettingsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (tourActive) {
      setSettingsOpen(false);
    }
  }, [tourActive]);

  useEffect(() => {
    if (!welcomeBannerId) {
      setBannerLeaving(false);
      return;
    }
    setBannerLeaving(false);
    const exitTimer = window.setTimeout(() => setBannerLeaving(true), 14580);
    const hideTimer = window.setTimeout(() => dismissWelcomeBanner(), 15000);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [welcomeBannerId, dismissWelcomeBanner]);

  const handleDismissBanner = () => {
    setBannerLeaving(true);
    window.setTimeout(() => dismissWelcomeBanner(), 420);
  };

  const handleReset = () => {
    resetDemoData();
    setJustReset(true);
    window.setTimeout(() => setJustReset(false), 2000);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--cb-border)] bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div
        className={`flex w-full items-center justify-between gap-1 px-2 py-2.5 min-[360px]:gap-2 min-[360px]:px-3 sm:gap-3 sm:px-6 sm:py-3 lg:px-8 ${
          isDoctor || isPwaMode ? 'flex-nowrap' : 'flex-wrap'
        }`}
      >
        {/* Brand + Mobile Nav Trigger */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          {!isPwaMode && (
            <button
              type="button"
              data-tour="header-mobile-menu"
              onClick={onToggleMobileNav}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] transition hover:text-[var(--cb-text)] sm:h-10 sm:w-10 lg:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setActiveSection(isDoctor || isPwaMode ? 'overview' : 'home')
            }
            className="flex min-w-0 items-center gap-1.5 text-left transition hover:opacity-85 min-[360px]:gap-2 sm:gap-3"
            title={
              isDoctor
                ? 'Mentor Dashboard'
                : isPwaMode
                ? 'My World Map'
                : 'Return to Official Home Page'
            }
          >
            <div className="h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-teal-200 bg-white shadow-xs min-[360px]:h-9 min-[360px]:w-9 min-[360px]:rounded-xl sm:h-10 sm:w-10 dark:border-teal-500/40">
              <img
                src="/logo/owl-doctor.svg"
                alt=""
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate font-display text-[12.5px] font-bold tracking-tight text-[var(--cb-text)] min-[360px]:text-base sm:text-lg">
                  Career Buddy
                </span>
                <span className="hidden items-center gap-1 rounded-full border border-teal-400/40 bg-teal-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-700 sm:inline-flex dark:text-teal-300">
                  {isDoctor ? (
                    <>
                      <Stethoscope className="h-3 w-3" />
                      Mentor Portal
                    </>
                  ) : (
                    'Career Quest'
                  )}
                </span>
              </div>
              <p className="hidden truncate text-xs text-[var(--cb-text-muted)] sm:block">
                {isDoctor
                  ? `Active Student: ${ecr.learner.name} · ${ecr.learner.grade}`
                  : `Electronic Career Record · ${ecr.learner.ecrCode}`}
              </p>
            </div>
          </button>
        </div>

        {/* Workspace Controls */}
        <div
          className={`flex items-center gap-1 sm:gap-2 ${
            isDoctor || isPwaMode ? 'shrink-0' : 'w-full sm:w-auto'
          }`}
        >
          {role === 'learner' && (
            <>
              <button
                type="button"
                data-tour="header-character-badge"
                onClick={() => {
                  setSettingsOpen(false);
                  setActiveSection('character');
                }}
                aria-label={`Open Character Hub (Level ${levelInfo.level})`}
                title={`${levelInfo.title} · Open Character Hub`}
                className={`flex items-center gap-1 rounded-xl border px-1.5 py-1 font-game text-[10.5px] font-bold transition min-[360px]:gap-1.5 min-[360px]:px-2.5 min-[360px]:py-1.5 min-[360px]:text-xs sm:px-3 ${
                  activeSection === 'character'
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-600 ring-2 ring-cyan-400/35 dark:text-cyan-300'
                    : 'border-cyan-400/30 bg-cyan-500/10 text-cyan-600 hover:border-cyan-400 hover:bg-cyan-500/20 dark:text-cyan-400'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0 min-[360px]:h-3.5 min-[360px]:w-3.5" />
                <span>Lv {levelInfo.level}</span>
                <span className="hidden text-[11px] font-medium opacity-80 sm:inline">
                  · {levelInfo.isMaxLevel ? 'MAX' : `${levelInfo.percent}%`}
                </span>
              </button>
              <div
                className="flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/10 px-1.5 py-1 font-game text-[10.5px] font-bold text-amber-700 min-[360px]:gap-1.5 min-[360px]:px-2.5 min-[360px]:py-1.5 min-[360px]:text-xs dark:border-yellow-400/30 dark:bg-yellow-500/10 dark:text-yellow-400 sm:px-3"
                title="Career Coins"
              >
                <Coins className="h-3 w-3 shrink-0 min-[360px]:h-3.5 min-[360px]:w-3.5" />
                <span>{rewards.careerCoins ?? 25}</span>
              </div>
            </>
          )}

          {isDoctor ? (
            <button
              type="button"
              onClick={toggleDarkTheme}
              aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] transition hover:border-teal-400 hover:text-teal-700 sm:h-10 sm:w-10 dark:hover:text-teal-300"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundEnabled ? 'Sound On' : 'Sound Muted'}
              className={`${
                isPwaMode ? 'hidden min-[400px]:inline-flex' : 'inline-flex'
              } h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-teal-500" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          )}

          {!isPwaMode && (
            <button
              type="button"
              onClick={() => setActiveSection('home')}
              title="Landing Page"
              className="hidden h-10 items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400 hover:text-teal-700 sm:inline-flex dark:hover:text-teal-300"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
          )}

          {/* Right-Aligned Settings + Profile Avatar Cluster */}
          <div
            data-tour="header-settings-profile"
            className={`${isDoctor || isPwaMode ? '' : 'ml-auto sm:ml-0'} flex items-center gap-1 sm:gap-2`}
          >
            <div ref={settingsContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((open) => !open)}
                aria-label="Settings"
                aria-expanded={settingsOpen}
                aria-controls="workspace-settings"
                title="Settings"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] transition hover:border-teal-400 hover:text-teal-700 min-[360px]:h-9 min-[360px]:w-9 sm:h-10 sm:w-10 dark:hover:text-teal-300"
              >
                <SettingsIcon className="h-4 w-4" />
              </button>

              {settingsOpen &&
                typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={settingsPopoverRef}
                    id="workspace-settings"
                    role="dialog"
                    aria-label="Settings"
                    style={{
                      top: popoverCoords.top,
                      right: popoverCoords.right,
                      maxHeight: `calc(100dvh - ${popoverCoords.top + 16}px - env(safe-area-inset-bottom))`,
                    }}
                    className="no-print cb-glass-chrome fixed z-[55] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 text-[var(--cb-text)] shadow-2xl"
                  >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[var(--cb-text)]">
                      {isDoctor ? 'Mentor Settings' : 'Settings'}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                      {isDoctor
                        ? 'Theme and workspace preferences.'
                        : 'Customize your quest space.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    aria-label="Close settings"
                    className="rounded-lg p-1 text-[var(--cb-text-muted)] transition hover:bg-[var(--cb-surface-alt)] hover:text-[var(--cb-text)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-[var(--cb-border)] pt-4">
                  <div className="flex items-center gap-2">
                    {isDarkMode ? <Moon className="h-4 w-4 text-teal-500" /> : <Sun className="h-4 w-4 text-amber-500" />}
                    <div>
                      <p className="text-xs font-semibold text-[var(--cb-text)]">Dark Mode</p>
                      <p className="text-[11px] text-[var(--cb-text-muted)]">
                        Active: {activeTheme.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Dark mode"
                    aria-checked={isDarkMode}
                    onClick={toggleDarkTheme}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      isDarkMode ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        isDarkMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {!isDoctor && (
                  <>
                    <div className="mt-4 flex items-center justify-between gap-4 border-t border-[var(--cb-border)] pt-4">
                      <div>
                        <p className="text-xs font-semibold text-[var(--cb-text)]">Sound Effects</p>
                        <p className="text-[11px] text-[var(--cb-text-muted)]">Play gentle chimes &amp; clicks.</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-label="Sound effects"
                        aria-checked={soundEnabled}
                        onClick={toggleSound}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          soundEnabled ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            soundEnabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4 border-t border-[var(--cb-border)] pt-4">
                      <div>
                        <p className="text-xs font-semibold text-[var(--cb-text)]">Simple 2D Mode</p>
                        <p className="text-[11px] text-[var(--cb-text-muted)]">Use 2D cards instead of 3D.</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-label="3D Reduced Motion"
                        aria-checked={reducedMotion3D}
                        onClick={() => {
                          if (reducedMotion3D) {
                            setSettingsOpen(false);
                          }
                          toggleReducedMotion3D();
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          reducedMotion3D ? 'bg-teal-700' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            reducedMotion3D ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </>
                )}

                {!isPwaMode && (
                  <div className="mt-4 border-t border-[var(--cb-border)] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">Sidebar Auto-Hide</p>
                        <p className="text-[11px] text-slate-500">
                          {sidebarAutoCloseMinutes === 0
                            ? 'Stays open until closed'
                            : `Auto-closes after ${sidebarAutoCloseMinutes} min`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-1">
                      {SIDEBAR_TIMER_OPTIONS.map((opt) => {
                        const active = sidebarAutoCloseMinutes === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSidebarAutoCloseMinutes(opt.value)}
                            className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                              active
                                ? 'bg-teal-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-4 border-t border-[var(--cb-border)] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-800">Quick Color Theme</p>
                    <span className="text-[10px] font-semibold text-[var(--cb-text-muted)]">
                      {activeTheme.name}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-5 gap-2">
                    {COLOR_THEMES.map((theme) => {
                      const active = appearance?.colorTheme === theme.id;
                      const isGlass = theme.id === 'liquid-glass';
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setColorTheme(theme.id)}
                          title={theme.name}
                          aria-label={`Select ${theme.name} theme`}
                          className={`relative mx-auto h-7 w-7 rounded-full border transition ${
                            active
                              ? 'scale-110 border-teal-600 ring-2 ring-teal-500/45'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{
                            background: isGlass
                              ? 'radial-gradient(circle at 30% 25%, #ffffff 0%, #7dd3fc 48%, #0066d6 100%)'
                              : `linear-gradient(135deg, ${theme.swatches[0]} 50%, ${theme.swatches[1]} 50%)`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Mobile PWA Install & Preview Controls (hidden when already installed standalone) */}
                {!isStandalonePwa && (
                  <div className="mt-4 space-y-2 border-t border-[var(--cb-border)] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsOpen(false);
                        void requestInstallOrGuide();
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-300/70 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Install Career Buddy App</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsOpen(false);
                        setPwaPreview(!isPwaPreview);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
                    >
                      <Smartphone className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                      <span>
                        {isPwaPreview ? 'Exit Mobile Preview' : 'Preview Mobile App'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="mt-3 border-t border-[var(--cb-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      setActiveSection('profile');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>{isDoctor ? 'Mentor profile & themes →' : 'More themes & effects →'}</span>
                  </button>
                </div>

                {role === 'learner' && (
                  <div className="mt-3 border-t border-[var(--cb-border)] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsOpen(false);
                        replayLearnerTour();
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>Replay Quick Tour</span>
                    </button>
                  </div>
                )}

                <div className="mt-3 border-t border-[var(--cb-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      logoutToHome();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      justReset
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70'
                    }`}
                  >
                    {justReset ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Demo Reset!</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Demo Progress</span>
                      </>
                    )}
                  </button>
                </div>
              </div>,
                  document.body
                )}
          </div>

          {/* Far Top-Right Profile Avatar */}
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setActiveSection('profile');
              }}
              aria-label={isDoctor ? 'Open Mentor Profile and Settings' : 'Open Profile and Settings'}
              title={
                isDoctor
                  ? `${mentorProfile?.name ?? 'Career Mentor'} · Profile & Settings`
                  : `${ecr.learner.name} · Profile & Settings`
              }
              className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 font-display text-xs font-bold text-white shadow-xs transition min-[360px]:h-9 min-[360px]:w-9 sm:h-10 sm:w-10 ${
                activeSection === 'profile'
                  ? 'ring-2 ring-teal-500 ring-offset-2 ring-offset-[var(--cb-surface)]'
                  : 'ring-2 ring-teal-500/35 hover:ring-teal-500'
              }`}
            >
              {!isDoctor && ecr.learner.avatarDataUrl ? (
                <img
                  src={ecr.learner.avatarDataUrl}
                  alt={ecr.learner.name}
                  className="h-full w-full object-cover"
                />
              ) : isDoctor ? (
                mentorProfile?.avatarInitials || 'CD'
              ) : (
                ecr.learner.avatarInitials
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Animated Post-Login Welcome Banner (Learner only; zero gamification animations in Mentor Portal) */}
      {!isDoctor && welcomeBannerId !== null && (
        <div
          key={welcomeBannerId}
          role="status"
          aria-live="polite"
          className={`relative border-t border-teal-100 bg-teal-50/70 px-3 py-2 text-xs text-teal-900 transition-colors sm:px-6 sm:py-1.5 ${
            bannerLeaving ? 'welcome-banner-exit' : 'welcome-banner-enter'
          }`}
        >
          <div className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
            <div className="flex min-w-0 flex-1 items-start gap-1.5 sm:items-center sm:gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0" />
              <span className="leading-snug">
                <strong>Hi {ecr.learner.preferredName}!</strong> Take it one fun step at a time with {ecr.learner.mentorName}.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  dismissWelcomeBanner();
                  startLearnerTour();
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-teal-800"
              >
                <Compass className="h-3 w-3" />
                <span>Quick Tour</span>
              </button>
              <span className="hidden text-[11px] opacity-75 md:inline">
                {ecr.learner.grade}
              </span>
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Dismiss welcome banner"
                className="rounded-md p-1 opacity-75 transition hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="welcome-banner-sweep pointer-events-none absolute bottom-0 left-0 h-[2px] w-full bg-teal-500/80"
          />
        </div>
      )}
      {!isDoctor && <MomentumCelebrationToast />}
    </header>
  );
};
