import React, { useEffect, useRef, useState } from 'react';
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
  Palette,
  Sparkles,
} from 'lucide-react';
import { getLevelProgress, useMockStore } from '../../shared/store/mockStore';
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
    rewards,
    appearance,
    welcomeBannerId,
    tourActive,
    dismissWelcomeBanner,
    startLearnerTour,
    replayLearnerTour,
    resetDemoData,
    toggleSound,
    toggleReducedMotion3D,
    setColorTheme,
    toggleDarkTheme,
    setSidebarAutoCloseMinutes,
  } = useMockStore();
  const activeTheme = getColorTheme(appearance?.colorTheme);
  const isDarkMode = activeTheme.isDark;
  const sidebarAutoCloseMinutes = appearance?.sidebarAutoCloseMinutes ?? 5;
  const levelInfo = getLevelProgress(rewards.totalPoints);
  const soundEnabled = rewards.soundEnabled ?? true;
  const reducedMotion3D = rewards.reducedMotion3D ?? false;
  const [justReset, setJustReset] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [bannerLeaving, setBannerLeaving] = useState(false);
  const settingsContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const handlePointerDownOutside = (event: PointerEvent) => {
      const container = settingsContainerRef.current;
      if (container && !container.contains(event.target as Node)) {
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
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand + Mobile Nav Trigger */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-tour="header-mobile-menu"
            onClick={onToggleMobileNav}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('home')}
            className="flex items-center gap-3 text-left transition hover:opacity-85"
            title="Return to Official Home Page"
          >
            <div className="h-10 w-10 overflow-hidden rounded-xl border border-teal-200 bg-white shadow-sm">
              <img
                src="/logo/owl-doctor.svg"
                alt=""
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Career Buddy
                </span>
                <span className="hidden rounded-full border border-teal-400/40 bg-teal-500/10 px-2 py-0.5 font-game text-[10px] font-bold uppercase tracking-wider text-teal-700 sm:inline-flex">
                  Career Quest
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Electronic Career Record · {ecr.learner.ecrCode}
              </p>
            </div>
          </button>
        </div>

        {/* Simplified Game HUD Controls */}
        <div className="flex w-full items-center gap-1.5 sm:w-auto sm:gap-2">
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
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-game text-xs font-bold transition sm:px-3 ${
                  activeSection === 'character'
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-600 ring-2 ring-cyan-400/35 dark:text-cyan-300'
                    : 'border-cyan-400/30 bg-cyan-500/10 text-cyan-600 hover:border-cyan-400 hover:bg-cyan-500/20 dark:text-cyan-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Lv {levelInfo.level}</span>
                <span className="hidden text-[11px] font-medium opacity-80 sm:inline">
                  · {levelInfo.isMaxLevel ? 'MAX' : `${levelInfo.percent}%`}
                </span>
              </button>
              <div
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 font-game text-xs font-bold text-amber-700 dark:border-yellow-400/30 dark:bg-yellow-500/10 dark:text-yellow-400 sm:px-3"
                title="Career Coins"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{rewards.careerCoins ?? 25}</span>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Muted'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-teal-500" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('home')}
            title="Home"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-teal-800"
          >
            <Home className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          {/* Right-Aligned Settings + Profile Avatar Cluster */}
          <div
            data-tour="header-settings-profile"
            className="ml-auto flex items-center gap-1.5 sm:ml-0 sm:gap-2"
          >
            <div ref={settingsContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setSettingsOpen((open) => !open)}
                aria-label="Settings"
                aria-expanded={settingsOpen}
                aria-controls="workspace-settings"
                title="Settings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
              >
                <SettingsIcon className="h-4 w-4" />
              </button>

              {settingsOpen && (
                <div
                  id="workspace-settings"
                  role="dialog"
                  aria-label="Settings"
                  className="absolute -right-10 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-xl sm:right-0"
                >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Settings
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Customize your quest space.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    aria-label="Close settings"
                    className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2">
                    {isDarkMode ? <Moon className="h-4 w-4 text-teal-500" /> : <Sun className="h-4 w-4 text-amber-500" />}
                    <div>
                      <p className="text-xs font-semibold text-slate-800">Dark Mode</p>
                      <p className="text-[11px] text-slate-500">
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
                      isDarkMode ? 'bg-teal-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        isDarkMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">Simple 2D Mode</p>
                    <p className="text-[11px] text-slate-500">Use 2D cards instead of 3D.</p>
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

                <div className="mt-4 border-t border-slate-100 pt-3">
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

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-800">Quick Color Theme</p>
                  <div className="mt-2 grid grid-cols-8 gap-1.5">
                    {COLOR_THEMES.map((theme) => {
                      const active = appearance?.colorTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setColorTheme(theme.id)}
                          title={theme.name}
                          aria-label={`Select ${theme.name} theme`}
                          className={`h-6 w-6 rounded-full border transition ${
                            active
                              ? 'scale-110 border-teal-600 ring-2 ring-teal-500/40'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${theme.swatches[0]} 50%, ${theme.swatches[1]} 50%)`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      setActiveSection('profile');
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>More themes &amp; effects →</span>
                  </button>
                </div>

                {role === 'learner' && (
                  <div className="mt-3 border-t border-slate-100 pt-3">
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
              </div>
            )}
          </div>

          {/* Far Top-Right Profile Avatar */}
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setActiveSection('profile');
              }}
              aria-label="Open Profile and Settings"
              title={`${ecr.learner.name} · Profile & Settings`}
              className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-600 font-display text-xs font-bold text-white shadow-xs transition ${
                activeSection === 'profile'
                  ? 'ring-2 ring-teal-500 ring-offset-2 ring-offset-[var(--cb-surface)]'
                  : 'ring-2 ring-teal-500/35 hover:ring-teal-500'
              }`}
            >
              {ecr.learner.avatarDataUrl ? (
                <img
                  src={ecr.learner.avatarDataUrl}
                  alt={ecr.learner.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                ecr.learner.avatarInitials
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Animated Post-Login Welcome Banner (auto-hides after 15s) */}
      {welcomeBannerId !== null && (
        <div
          key={welcomeBannerId}
          role="status"
          aria-live="polite"
          className={`relative border-t px-4 py-1.5 text-xs transition-colors sm:px-6 ${
            bannerLeaving ? 'welcome-banner-exit' : 'welcome-banner-enter'
          } ${
            role === 'doctor'
              ? 'border-indigo-100 bg-indigo-50/80 text-indigo-900'
              : 'border-teal-100 bg-teal-50/70 text-teal-900'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              {role === 'doctor' ? (
                <span>
                  <strong>Mentor Mode ({ecr.learner.mentorName}):</strong> Viewing {ecr.learner.name}&apos;s record &amp; private mentor notes.
                </span>
              ) : (
                <span>
                  <strong>Hi {ecr.learner.preferredName}!</strong> Take it one fun step at a time with {ecr.learner.mentorName}.
                </span>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              {role === 'learner' && (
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
                  <span>Take Quick Tour</span>
                </button>
              )}
              <span className="hidden text-[11px] opacity-75 md:inline">
                {ecr.learner.grade}
              </span>
              <button
                type="button"
                onClick={handleDismissBanner}
                aria-label="Dismiss welcome banner"
                className="rounded-md p-0.5 opacity-60 transition hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div
            aria-hidden="true"
            className={`welcome-banner-sweep pointer-events-none absolute bottom-0 left-0 h-[2px] w-full ${
              role === 'doctor' ? 'bg-indigo-500/70' : 'bg-teal-500/80'
            }`}
          />
        </div>
      )}
      <MomentumCelebrationToast />
    </header>
  );
};
