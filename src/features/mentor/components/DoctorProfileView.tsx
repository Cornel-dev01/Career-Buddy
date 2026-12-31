import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  LogOut,
  Moon,
  Palette,
  PanelLeftClose,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { COLOR_THEMES, getColorTheme } from '../../../shared/theme/themes';
import { resolveDeviceDefaultTheme } from '../../../shared/theme/deviceTheme';
import type {
  GlassStyleId,
  MentorSessionMode,
  SidebarAutoCloseMinutes,
} from '../../../shared/types/ecr';

const GLASS_STYLE_OPTIONS: { id: GlassStyleId; label: string }[] = [
  { id: 'frosted', label: 'Frosted' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'matte', label: 'Soft Matte' },
];

const SIDEBAR_TIMER_OPTIONS: { value: SidebarAutoCloseMinutes; label: string }[] = [
  { value: 0, label: 'Off' },
  { value: 3, label: '3 min' },
  { value: 5, label: '5 min' },
  { value: 8, label: '8 min' },
];

const ALL_SESSION_MODES: MentorSessionMode[] = [
  'Video Call',
  'Audio Call',
  'Async Message',
];

const inputClass =
  'mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none transition focus:border-teal-500 focus:bg-[var(--cb-surface)]';

export const DoctorProfileView: React.FC = () => {
  const {
    mentorProfile,
    appearance,
    updateMentorProfile,
    setColorTheme,
    setFollowDeviceTheme,
    toggleDarkTheme,
    setSidebarAutoCloseMinutes,
    setGlassTransparency,
    toggleGlassOnAllThemes,
    setGlassStyle,
    toggleGlassAmbientGlow,
    logoutToHome,
    resetDemoData,
  } = useMockStore();

  const [name, setName] = useState(mentorProfile?.name ?? 'Dr. Priya Patel');
  const [credential, setCredential] = useState(
    mentorProfile?.credential ?? 'Clinical Career Mentor, Ed.D.'
  );
  const [email, setEmail] = useState(
    mentorProfile?.email ?? 'mentor@careerbuddy.edu'
  );
  const [bio, setBio] = useState(mentorProfile?.bio ?? '');
  const [specialties, setSpecialties] = useState<string[]>(
    mentorProfile?.specialties ?? []
  );
  const [newSpecialty, setNewSpecialty] = useState('');
  const [sessionModes, setSessionModes] = useState<MentorSessionMode[]>(
    mentorProfile?.sessionModes ?? ['Video Call', 'Async Message']
  );
  const [availabilitySlots, setAvailabilitySlots] = useState<string[]>(
    mentorProfile?.availabilitySlots ?? []
  );
  const [newSlot, setNewSlot] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const { isPwaMode } = usePwa();
  const activeThemeId = appearance?.colorTheme ?? 'ocean';
  const activeTheme = getColorTheme(activeThemeId);
  const sidebarAutoCloseMinutes = appearance?.sidebarAutoCloseMinutes ?? 5;
  const glassTransparency = appearance?.glassTransparency ?? 50;
  const glassOnAllThemes = appearance?.glassOnAllThemes ?? true;
  const glassStyle: GlassStyleId = appearance?.glassStyle ?? 'frosted';
  const glassAmbientGlow = appearance?.glassAmbientGlow ?? true;
  const followDeviceTheme =
    appearance?.followDeviceTheme !== false && !appearance?.hasCustomThemeChoice;
  const deviceThemeInfo = resolveDeviceDefaultTheme({ isPwaMode });
  const isGlassActiveForTheme =
    activeThemeId === 'liquid-glass' || glassOnAllThemes;

  const toggleMode = (mode: MentorSessionMode) => {
    setSessionModes((prev) =>
      prev.includes(mode)
        ? prev.length > 1
          ? prev.filter((m) => m !== mode)
          : prev
        : [...prev, mode]
    );
  };

  const handleAddSpecialty = () => {
    const clean = newSpecialty.trim();
    if (!clean || specialties.includes(clean)) return;
    setSpecialties((prev) => [...prev, clean]);
    setNewSpecialty('');
  };

  const handleAddSlot = () => {
    const clean = newSlot.trim();
    if (!clean || availabilitySlots.includes(clean)) return;
    setAvailabilitySlots((prev) => [...prev, clean]);
    setNewSlot('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMentorProfile({
      name,
      credential,
      email,
      bio,
      specialties,
      sessionModes,
      availabilitySlots,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 font-display text-lg font-bold text-white shadow-xs">
              {mentorProfile?.avatarInitials || 'CD'}
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Career Doctor Profile
              </span>
              <h1 className="mt-1 truncate font-display text-xl font-bold text-[var(--cb-text)] sm:text-2xl">
                {mentorProfile?.name || 'Career Mentor'}
              </h1>
              <p className="truncate text-xs text-[var(--cb-text-muted)] sm:text-sm">
                {mentorProfile?.credential} · {mentorProfile?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutToHome}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400 sm:self-center"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Mentor Identity & Availability */}
        <form
          onSubmit={handleSave}
          className="min-w-0 space-y-5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-6 lg:col-span-7"
        >
          <div className="border-b border-[var(--cb-border)] pb-3.5">
            <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
              Mentor Credentials &amp; Availability
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
              Shown to students when they opt for human mentorship instead of Dr Who&apos;s-Who AI.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[var(--cb-text)]">
              Full Name
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-semibold text-[var(--cb-text)]">
              Email Address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[var(--cb-text)]">
            Clinical Credential / Role Title
            <input
              type="text"
              value={credential}
              onChange={(e) => setCredential(e.target.value)}
              placeholder="e.g., Clinical Career Mentor, Ed.D."
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-semibold text-[var(--cb-text)]">
            Short Mentor Bio
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={inputClass}
            />
          </label>

          {/* Session Modes */}
          <div>
            <p className="text-xs font-semibold text-[var(--cb-text)]">
              Offered Mentorship Formats
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_SESSION_MODES.map((mode) => {
                const active = sessionModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleMode(mode)}
                    aria-pressed={active}
                    className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-teal-600 bg-teal-700 text-white'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specialties */}
          <div>
            <p className="text-xs font-semibold text-[var(--cb-text)]">
              Guidance Specialties
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {specialties.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() =>
                      setSpecialties((prev) => prev.filter((s) => s !== item))
                    }
                    aria-label={`Remove ${item}`}
                    className="opacity-70 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value)}
                placeholder="Add a specialty (e.g., Bursary Coaching)"
                className="min-w-0 flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddSpecialty}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] hover:border-teal-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Weekly Availability Slots */}
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cb-text)]">
              <CalendarClock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Weekly Office Hours
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {availabilitySlots.map((slot) => (
                <span
                  key={slot}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--cb-text)]"
                >
                  {slot}
                  <button
                    type="button"
                    onClick={() =>
                      setAvailabilitySlots((prev) => prev.filter((s) => s !== slot))
                    }
                    aria-label={`Remove ${slot}`}
                    className="text-[var(--cb-text-muted)] hover:text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                placeholder="e.g., Wed · 16:00 – 17:30"
                className="min-w-0 flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] hover:border-teal-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-border)] pt-4">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Mentor profile saved!
              </span>
            ) : (
              <span className="text-xs text-[var(--cb-text-muted)]">
                Saved locally in your browser.
              </span>
            )}
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800"
            >
              <Save className="h-4 w-4" />
              Save Mentor Profile
            </button>
          </div>
        </form>

        {/* Right: Color Theme & Workspace Preferences */}
        <section className="min-w-0 space-y-5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 shadow-2xs sm:p-6 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Palette className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
                  Color Theme
                </h2>
                <p className="text-xs text-[var(--cb-text-muted)]">
                  Adapts the entire Mentor Portal.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeTheme.swatches[0] }}
              />
              {activeTheme.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {COLOR_THEMES.map((theme) => {
              const isSelected = theme.id === activeThemeId;
              const isGlass = theme.id === 'liquid-glass';
              if (isGlass) {
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setColorTheme(theme.id)}
                    aria-pressed={isSelected}
                    className={`cb-glass-card col-span-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/80 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/85 shadow-2xs"
                        style={{
                          background:
                            'radial-gradient(circle at 28% 22%, #ffffff 0%, #7dd3fc 48%, #0066d6 100%)',
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-white" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-display text-xs font-bold text-[var(--cb-text)]">
                            {theme.name}
                          </p>
                          {theme.badge && (
                            <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[9.5px] font-bold tracking-wide text-white">
                              {theme.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--cb-text-muted)]">
                          {theme.tagline}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              }
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setColorTheme(theme.id)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/80 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400'
                  }`}
                >
                  <div className="mb-2 flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches[0] }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches[1] }}
                    />
                  </div>
                  <p className="font-display text-xs font-bold text-[var(--cb-text)]">
                    {theme.name}
                  </p>
                  <p className="text-[11px] text-[var(--cb-text-muted)]">
                    {theme.tagline}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Glass & Transparency Studio */}
          <div className="space-y-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                <div>
                  <p className="text-xs font-semibold text-[var(--cb-text)]">
                    Glass &amp; Transparency
                  </p>
                  <p className="text-[11px] text-[var(--cb-text-muted)]">
                    Apply frosted glass across {activeTheme.name} &amp; other themes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={glassOnAllThemes}
                aria-label="Apply glass effect to all themes"
                onClick={toggleGlassOnAllThemes}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  glassOnAllThemes ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    glassOnAllThemes ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {isGlassActiveForTheme && (
              <div className="space-y-2.5 border-t border-[var(--cb-border)] pt-2.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-medium text-[var(--cb-text-muted)]">
                    <span>Transparency</span>
                    <span className="font-bold text-teal-700 dark:text-teal-300">
                      {glassTransparency}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={glassTransparency}
                    onChange={(e) => setGlassTransparency(Number(e.target.value))}
                    aria-label="Glass transparency level"
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-teal-600"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1">
                  {GLASS_STYLE_OPTIONS.map((opt) => {
                    const active = glassStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGlassStyle(opt.id)}
                        className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-teal-700 text-white shadow-2xs'
                            : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-medium text-[var(--cb-text-muted)]">
                    Ambient background glow
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={glassAmbientGlow}
                    aria-label="Ambient background glow"
                    onClick={toggleGlassAmbientGlow}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      glassAmbientGlow ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`dark-mode-switch-thumb inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        glassAmbientGlow ? 'translate-x-4' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Match Device Theme Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
              <div>
                <p className="text-xs font-semibold text-[var(--cb-text)]">
                  Match Device Theme
                </p>
                <p className="text-[11px] text-[var(--cb-text-muted)]">
                  {followDeviceTheme
                    ? `On — ${deviceThemeInfo.deviceSummary}`
                    : `Off — Custom (${activeTheme.name})`}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={followDeviceTheme}
              aria-label="Match device theme"
              onClick={() => setFollowDeviceTheme(!followDeviceTheme, isPwaMode)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                followDeviceTheme ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  followDeviceTheme ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Quick Dark Mode Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
            <div className="flex items-center gap-2.5">
              {activeTheme.isDark ? (
                <Moon className="h-4 w-4 text-teal-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              <div>
                <p className="text-xs font-semibold text-[var(--cb-text)]">
                  Quick Dark Mode
                </p>
                <p className="text-[11px] text-[var(--cb-text-muted)]">
                  Switch between light and dark palettes.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={activeTheme.isDark}
              aria-label="Toggle dark mode"
              onClick={toggleDarkTheme}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                activeTheme.isDark ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span
                className={`dark-mode-switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  activeTheme.isDark ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Sidebar Auto-Hide (hidden in mobile PWA mode) */}
          {!isPwaMode && (
            <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
              <div className="flex items-center gap-2.5">
                <PanelLeftClose className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <div>
                  <p className="text-xs font-semibold text-[var(--cb-text)]">
                    Sidebar Auto-Hide Timer
                  </p>
                  <p className="text-[11px] text-[var(--cb-text-muted)]">
                    {sidebarAutoCloseMinutes === 0
                      ? 'Stays open until collapsed manually'
                      : `Auto-collapses after ${sidebarAutoCloseMinutes} minutes`}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1">
                {SIDEBAR_TIMER_OPTIONS.map((opt) => {
                  const active = sidebarAutoCloseMinutes === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSidebarAutoCloseMinutes(opt.value)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-teal-700 text-white shadow-2xs'
                          : 'text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reset Demo Data */}
          <div className="border-t border-[var(--cb-border)] pt-3.5">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--cb-text-muted)] hover:text-rose-600 dark:hover:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset demo caseload &amp; requests
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/70 bg-rose-50 px-3 py-2.5 text-xs dark:border-rose-500/40 dark:bg-rose-950/40">
                <span className="font-medium text-rose-800 dark:text-rose-200">
                  Reset all demo data?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Yes, reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--cb-text)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
