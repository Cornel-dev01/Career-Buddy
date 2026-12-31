import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  GraduationCap,
  LogOut,
  Moon,
  Palette,
  Play,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { buildAppPath } from '../../../app/router';
import { usePwa } from '../../../shared/pwa';
import { useMockStore } from '../../../shared/store/mockStore';
import { COLOR_THEMES, getColorTheme } from '../../../shared/theme/themes';
import type { UserRole } from '../../../shared/types/ecr';
import { PwaLoginBackdrop } from './PwaLoginBackdrop';

const GRADE_OPTIONS = [
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
];

const inputClass =
  'mt-1.5 min-h-[46px] w-full min-w-0 rounded-2xl border border-[var(--cb-border)] bg-white px-4 py-2.5 text-base text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)]/70 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white';

export const PwaLoginView: React.FC = () => {
  const {
    role,
    ecr,
    mentorProfile,
    authSession,
    appearance,
    loginAccount,
    loadDemoHeroAccount,
    registerAccount,
    startOwlIntro,
    logoutToHome,
    setActiveSection,
    setColorTheme,
    toggleDarkTheme,
  } = useMockStore();

  const { isPwaPreview, isStandalonePwa, setPwaPreview } = usePwa();

  const activeTheme = getColorTheme(appearance?.colorTheme);
  const isLiquidGlass = activeTheme.id === 'liquid-glass';

  // Sign In is active by default on the installed mobile PWA landing page
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('learner');
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Create Hero / Mentor fields
  const [regName, setRegName] = useState('');
  const [regCallsign, setRegCallsign] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regGradeOrCred, setRegGradeOrCred] = useState('');
  const [regSchool, setRegSchool] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCompanionName, setRegCompanionName] = useState('');
  const [regHeroMotto, setRegHeroMotto] = useState('');
  const [regAvatarDataUrl, setRegAvatarDataUrl] = useState<string | undefined>(
    undefined
  );

  const replaceToWorkspace = (targetRole: UserRole) => {
    try {
      window.history.replaceState(
        null,
        '',
        buildAppPath(targetRole, 'overview')
      );
    } catch {
      // Ignore History API restrictions
    }
  };

  const handleContinueSession = () => {
    replaceToWorkspace(role);
    setActiveSection('overview');
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    if (nextRole === authRole) return;
    setAuthRole(nextRole);
    setCreateStep(1);
    setRegGradeOrCred(
      nextRole === 'learner' ? '' : 'Clinical Career Mentor, Ed.D.'
    );
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRegAvatarDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const canAdvanceStep1 =
    regName.trim().length > 0 &&
    regEmail.trim().length > 0 &&
    regPassword.length >= 6;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (authTab === 'login') {
      replaceToWorkspace(authRole);
      loginAccount({
        email:
          loginEmail.trim() ||
          (authRole === 'doctor'
            ? 'mentor@careerbuddy.edu'
            : 'explorer@careerbuddy.edu'),
        role: authRole,
      });
      return;
    }

    if (authRole === 'learner' && createStep < 3) {
      if (createStep === 1 && !canAdvanceStep1) return;
      setCreateStep((prev) => (prev === 1 ? 2 : 3));
      return;
    }

    if (!regName.trim() || !regEmail.trim()) return;

    if (authRole === 'learner') {
      // Do not replace URL yet; AppShell replaces '/' -> '/discovery' once OwlIntro commits registration.
      startOwlIntro({
        fullName: regName,
        email: regEmail,
        role: 'learner',
        gradeOrCredential: regGradeOrCred,
        school: regSchool,
        callsign: regCallsign,
        companionName: regCompanionName,
        heroMotto: regHeroMotto,
        avatarDataUrl: regAvatarDataUrl,
      });
      return;
    }

    replaceToWorkspace('doctor');
    registerAccount({
      fullName: regName,
      email: regEmail,
      role: 'doctor',
      gradeOrCredential: regGradeOrCred,
    });
  };

  const handleDemoLaunch = () => {
    if (authRole === 'doctor') {
      replaceToWorkspace('doctor');
      loginAccount({
        email: mentorProfile?.email || 'mentor@careerbuddy.edu',
        role: 'doctor',
        displayName: mentorProfile?.name || 'Dr. Priya Patel',
      });
      return;
    }
    replaceToWorkspace('learner');
    loadDemoHeroAccount();
  };

  const previewInitials =
    regName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'CB';

  const returningName =
    role === 'doctor'
      ? mentorProfile?.name || authSession.displayName || 'Career Mentor'
      : authSession.displayName || ecr.learner.name || 'Explorer';

  const returningInitials =
    role === 'doctor'
      ? mentorProfile?.avatarInitials || 'CD'
      : ecr.learner.avatarInitials || 'CB';

  const liquidGlassTheme = COLOR_THEMES.find((t) => t.id === 'liquid-glass');
  const classicThemes = COLOR_THEMES.filter((t) => t.id !== 'liquid-glass');

  return (
    <div className="cb-page-root relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-clip bg-[var(--cb-bg)] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[var(--cb-text)]">
      {/* Creative Theme-Reactive Sky Quest Horizon Backdrop */}
      <PwaLoginBackdrop theme={activeTheme} />

      {/* Compact Top Utility Strip */}
      <div className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/85 px-3 py-1 text-[11px] font-semibold text-[var(--cb-text-muted)] shadow-2xs backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
          <span>{activeTheme.name}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isLiquidGlass && (
            <button
              type="button"
              onClick={() => setColorTheme('liquid-glass')}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/85 px-2.5 py-1 text-[11px] font-bold text-teal-700 shadow-2xs transition hover:border-teal-400 dark:text-teal-300"
              title="Switch to Transparent theme"
            >
              <Sparkles className="h-3 w-3" />
              <span>Transparent</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleDarkTheme}
            aria-label={activeTheme.isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/85 text-[var(--cb-text-muted)] shadow-2xs transition hover:border-teal-400 hover:text-[var(--cb-text)]"
          >
            {activeTheme.isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          {isPwaPreview && !isStandalonePwa && (
            <button
              type="button"
              onClick={() => setPwaPreview(false)}
              className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)]/85 px-2.5 py-1 text-[11px] font-semibold text-[var(--cb-text-muted)] shadow-2xs transition hover:border-teal-400 hover:text-[var(--cb-text)]"
            >
              Web View
            </button>
          )}
        </div>
      </div>

      {/* Main Centered Login Canvas */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-md flex-col gap-3 py-3 sm:gap-4 sm:py-5">
        {/* Centered Brand Emblem & Greeting */}
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-[26px] opacity-60 blur-md"
              style={{
                background: `radial-gradient(circle, ${activeTheme.tokens.accent}55 0%, transparent 72%)`,
              }}
            />
            <div className="cb-glass-card relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] border border-[var(--cb-border)] bg-[var(--cb-surface)]/90 p-1.5 shadow-lg sm:h-18 sm:w-18 sm:rounded-[22px] sm:p-2">
              <img
                src="/logo/owl-doctor.svg"
                alt="Career Buddy"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
          <h1 className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-[var(--cb-text)] drop-shadow-2xs sm:mt-3.5 sm:text-[26px]">
            Welcome to Career Buddy
          </h1>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--cb-text-muted)] sm:text-sm">
            Sign in to jump straight into your Career Quest world — calm, youth-safe, and built for mobile.
          </p>
        </div>

        {/* Returning Signed-In Session Fast-Path Card */}
        {authSession.isAuthenticated && (
          <section
            aria-label="Continue saved session"
            className="cb-glass-card rounded-3xl border border-teal-300/70 bg-white p-4 shadow-md"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-700 font-display text-sm font-bold text-white shadow-sm">
                {role !== 'doctor' && ecr.learner.avatarDataUrl ? (
                  <img
                    src={ecr.learner.avatarDataUrl}
                    alt={returningName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  returningInitials
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  {role === 'doctor' ? 'Saved Mentor Session' : 'Welcome Back, Hero'}
                </p>
                <p className="truncate font-display text-base font-bold text-[var(--cb-text)]">
                  {returningName}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleContinueSession}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 active:scale-[0.99]"
              >
                <span>Continue as {returningName.split(' ')[0]}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={logoutToHome}
                aria-label="Sign out of saved session"
                title="Sign out"
                className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] transition hover:border-rose-300 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* Primary Auth Card */}
        <section className="cb-glass-card rounded-3xl border border-[var(--cb-border)] bg-white p-4 shadow-xl sm:p-6">
          {/* Segmented Tab Switcher: Sign In (default) <-> Create Hero */}
          <div
            role="tablist"
            aria-label="Account mode"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'login'}
              onClick={() => setAuthTab('login')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                authTab === 'login'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'register'}
              onClick={() => {
                setAuthTab('register');
                setCreateStep(1);
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                authTab === 'register'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Hero</span>
            </button>
          </div>

          {/* Role Toggle: Student Hero vs Career Doctor */}
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleRoleSwitch('learner')}
              aria-pressed={authRole === 'learner'}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                authRole === 'learner'
                  ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                  : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400'
              }`}
            >
              <GraduationCap className="h-4 w-4 shrink-0" />
              <span>Student Hero</span>
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('doctor')}
              aria-pressed={authRole === 'doctor'}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition ${
                authRole === 'doctor'
                  ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                  : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400'
              }`}
            >
              <Stethoscope className="h-4 w-4 shrink-0" />
              <span>Career Doctor</span>
            </button>
          </div>

          {/* SIGN IN FORM (DEFAULT) */}
          {authTab === 'login' ? (
            <div className="mt-4 space-y-4">
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <label className="block">
                  <span className="text-xs font-semibold text-[var(--cb-text)]">
                    Email Address
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={
                      authRole === 'doctor'
                        ? 'mentor@careerbuddy.edu'
                        : 'you@school.edu'
                    }
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-[var(--cb-text)]">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={inputClass}
                  />
                </label>

                <button
                  type="submit"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-teal-800 active:scale-[0.99]"
                >
                  <span>
                    Sign In as{' '}
                    {authRole === 'doctor' ? 'Career Doctor' : 'Student Hero'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Quick 1-Tap Demo Button */}
              <div className="border-t border-[var(--cb-border)] pt-3.5">
                <button
                  type="button"
                  onClick={handleDemoLaunch}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-teal-300/80 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-900 transition hover:bg-teal-100/80 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-100"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {authRole === 'doctor'
                      ? 'Try Mentor Demo (Dr. Priya Patel)'
                      : 'Try Demo Hero (Alex · Lv 4)'}
                  </span>
                </button>
              </div>
            </div>
          ) : authRole === 'doctor' ? (
            /* CAREER DOCTOR REGISTRATION */
            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-[var(--cb-text)]">
                  Full Name *
                </span>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g., Dr. Priya Patel"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[var(--cb-text)]">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="doctor@clinic.edu"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[var(--cb-text)]">
                  Clinical Credential
                </span>
                <input
                  type="text"
                  value={regGradeOrCred}
                  onChange={(e) => setRegGradeOrCred(e.target.value)}
                  placeholder="Clinical Career Mentor, Ed.D."
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[var(--cb-text)]">
                  Password * (min 6 chars)
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className={inputClass}
                />
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-teal-800"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Create Mentor Account</span>
              </button>
            </form>
          ) : (
            /* STUDENT HERO 3-STEP CHARACTER CREATOR */
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Compact Step Dots */}
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[var(--cb-text-muted)]">
                <span>Step {createStep} of 3</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-all ${
                        step === createStep
                          ? 'w-6 bg-teal-600'
                          : step < createStep
                          ? 'w-3 bg-teal-400'
                          : 'w-2 bg-[var(--cb-border)]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {createStep === 1 && (
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      Your Name *
                    </span>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="First & last name"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      Email Address *
                    </span>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@school.edu"
                      className={inputClass}
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-[var(--cb-text)]">
                        Grade
                      </span>
                      <select
                        value={regGradeOrCred}
                        onChange={(e) => setRegGradeOrCred(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Pick grade</option>
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[var(--cb-text)]">
                        Hero Callsign
                      </span>
                      <input
                        type="text"
                        value={regCallsign}
                        onChange={(e) => setRegCallsign(e.target.value)}
                        placeholder="Optional"
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      Password * (min 6 chars)
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Create a secure password"
                      className={inputClass}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={!canAdvanceStep1}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-teal-800 disabled:opacity-50"
                  >
                    <span>Next: Theme &amp; Owl</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {createStep === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--cb-text)]">
                      <Palette className="h-3.5 w-3.5 text-teal-600" />
                      Pick Your Theme (Live!)
                    </span>

                    {liquidGlassTheme && (
                      <button
                        type="button"
                        onClick={() => setColorTheme(liquidGlassTheme.id)}
                        className={`mt-2 flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                          appearance.colorTheme === liquidGlassTheme.id
                            ? 'border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/20'
                            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-5 w-5 shrink-0 rounded-full border border-white/80 shadow-xs"
                            style={{
                              background: `linear-gradient(135deg, ${liquidGlassTheme.swatches[0]} 35%, ${liquidGlassTheme.swatches[1]} 100%)`,
                            }}
                          />
                          <span>{liquidGlassTheme.name}</span>
                        </span>
                        <span className="text-[11px] font-medium text-[var(--cb-text-muted)]">
                          {liquidGlassTheme.tagline}
                        </span>
                      </button>
                    )}

                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {classicThemes.map((theme) => {
                        const active = appearance.colorTheme === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => setColorTheme(theme.id)}
                            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                              active
                                ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-500/20 dark:bg-teal-500/20 dark:text-teal-100'
                                : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)]'
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                              style={{
                                background: `linear-gradient(135deg, ${theme.swatches[0]} 50%, ${theme.swatches[1]} 50%)`,
                              }}
                            />
                            <span className="truncate">{theme.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      Name Your Owl Companion (optional)
                    </span>
                    <input
                      type="text"
                      value={regCompanionName}
                      onChange={(e) => setRegCompanionName(e.target.value)}
                      placeholder="Dr Who's-Who"
                      className={inputClass}
                    />
                  </label>

                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-700 font-display text-xs font-bold text-white">
                      {regAvatarDataUrl ? (
                        <img
                          src={regAvatarDataUrl}
                          alt="Avatar preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        previewInitials
                      )}
                    </div>
                    <label className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)]">
                      <Camera className="h-4 w-4 text-teal-600" />
                      <span>{regAvatarDataUrl ? 'Change Photo' : 'Add Photo (optional)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCreateStep(1)}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--cb-text)]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-2 text-sm font-bold text-white shadow-sm"
                    >
                      <span>Next: Review</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {createStep === 3 && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 text-xs">
                    <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      Level 1 Hero Ready
                    </p>
                    <p className="mt-1 font-display text-base font-bold text-[var(--cb-text)]">
                      {regName || 'New Explorer'}
                    </p>
                    <p className="mt-0.5 text-[var(--cb-text-muted)]">
                      {regGradeOrCred || 'Grades 4–12'} · Companion:{' '}
                      {regCompanionName.trim() || "Dr Who's-Who"} · Theme:{' '}
                      {activeTheme.name}
                    </p>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      School Name (optional)
                    </span>
                    <input
                      type="text"
                      value={regSchool}
                      onChange={(e) => setRegSchool(e.target.value)}
                      placeholder="Your school"
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[var(--cb-text)]">
                      Hero Motto (optional)
                    </span>
                    <input
                      type="text"
                      value={regHeroMotto}
                      onChange={(e) => setRegHeroMotto(e.target.value)}
                      placeholder="Write anything that inspires you"
                      className={inputClass}
                    />
                  </label>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCreateStep(2)}
                      className="inline-flex min-h-[46px] items-center justify-center gap-1 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--cb-text)]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-md"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Start Adventure!</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </section>
      </main>

      {/* Calm Youth-Safe Footer Note */}
      <footer className="relative z-10 mx-auto flex w-full max-w-md items-center justify-center pt-2 text-center">
        <div className="cb-glass-card inline-flex items-center gap-1.5 rounded-full border border-[var(--cb-border)] px-3 py-1 text-[11px] font-medium text-[var(--cb-text-muted)] shadow-2xs">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300" />
          <span>Ad-free, stress-free, and youth-safe for Grades 4–12.</span>
        </div>
      </footer>
    </div>
  );
};
