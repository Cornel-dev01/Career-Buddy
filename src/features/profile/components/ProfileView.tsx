import React, { Suspense, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Download,
  Lightbulb,
  LogOut,
  Moon,
  Palette,
  PanelLeftClose,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { getLevelProgress, useMockStore } from '../../../shared/store/mockStore';
import { usePwa } from '../../../shared/pwa';
import { getOwlGrowthPhase } from '../../../shared/components/three/owlGrowthPhases';
import { COLOR_THEMES, getColorTheme } from '../../../shared/theme/themes';
import { resolveDeviceDefaultTheme } from '../../../shared/theme/deviceTheme';
import { FALLING_EFFECTS } from '../../../shared/theme/effects';
import type {
  GlassStyleId,
  SidebarAutoCloseMinutes,
} from '../../../shared/types/ecr';
import { DoctorProfileView } from '../../mentor/components/DoctorProfileView';

const GLASS_STYLE_OPTIONS: {
  id: GlassStyleId;
  label: string;
  desc: string;
}[] = [
  { id: 'frosted', label: 'Frosted', desc: 'Balanced soft blur' },
  { id: 'crystal', label: 'Crystal', desc: 'Crisp glass sheen' },
  { id: 'matte', label: 'Soft Matte', desc: 'Calm low-glare' },
];

const SIDEBAR_TIMER_OPTIONS: { value: SidebarAutoCloseMinutes; label: string }[] = [
  { value: 0, label: 'Off' },
  { value: 3, label: '3 min' },
  { value: 5, label: '5 min' },
  { value: 8, label: '8 min' },
];

const OwlEvolution3D = React.lazy(() =>
  import('../../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

function resizeAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG, PNG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load the selected image.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';

const labelClass = 'text-sm font-medium text-slate-700 dark:text-slate-300';

const Toggle: React.FC<{ on: boolean; onClick: () => void; label: string }> = ({
  on,
  onClick,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={onClick}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
      on ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'
    }`}
  >
    <span
      className={`dark-mode-switch-thumb inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
        on ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export const ProfileView: React.FC = () => {
  const role = useMockStore((s) => s.role);
  if (role === 'doctor') {
    return <DoctorProfileView />;
  }
  return <LearnerProfileView />;
};

const LearnerProfileView: React.FC = () => {
  const {
    role,
    ecr,
    rewards,
    appearance,
    onboarding,
    updateLearnerProfile,
    toggleSound,
    toggleReducedMotion3D,
    setColorTheme,
    setFollowDeviceTheme,
    toggleDarkTheme,
    setFallingEffect,
    setEffectIntensity,
    setSidebarAutoCloseMinutes,
    setGlassTransparency,
    toggleGlassOnAllThemes,
    setGlassStyle,
    toggleGlassAmbientGlow,
    toggleHintsEnabled,
    replayLearnerTour,
    logoutToHome,
    resetDemoData,
  } = useMockStore();
  const {
    isPwaMode,
    isStandalonePwa,
    isPwaPreview,
    requestInstallOrGuide,
    setPwaPreview,
  } = usePwa();

  const levelInfo = getLevelProgress(rewards.totalPoints);
  const currentPhase = getOwlGrowthPhase(levelInfo.level);

  const [name, setName] = useState(ecr.learner.name);
  const [preferredName, setPreferredName] = useState(ecr.learner.preferredName);
  const [grade, setGrade] = useState(ecr.learner.grade);
  const [school, setSchool] = useState(ecr.learner.school);
  const [age, setAge] = useState(String(ecr.learner.age));
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      updateLearnerProfile({ avatarDataUrl: dataUrl });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not save photo.');
    }
  };

  const handleRemovePhoto = () => {
    setPhotoError(null);
    updateLearnerProfile({ avatarDataUrl: undefined });
  };

  const soundEnabled = rewards.soundEnabled ?? true;
  const reducedMotion3D = rewards.reducedMotion3D ?? false;
  const activeThemeId = appearance?.colorTheme ?? 'ocean';
  const activeTheme = getColorTheme(activeThemeId);
  const activeEffectId = appearance?.fallingEffect ?? 'none';
  const effectIntensity = appearance?.effectIntensity ?? 'gentle';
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

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = Number.parseInt(age, 10);
    updateLearnerProfile({
      name,
      preferredName,
      grade,
      school,
      age:
        Number.isFinite(parsedAge) && parsedAge > 5 && parsedAge < 25
          ? parsedAge
          : ecr.learner.age,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hidden avatar file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
        aria-label="Upload profile picture"
      />

      {/* Header */}
      <section className="hud-panel p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Change profile picture"
              className="group relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-teal-600 font-display text-base font-bold text-white shadow-sm ring-2 ring-teal-500/30 transition hover:ring-teal-500 sm:h-14 sm:w-14 sm:text-lg"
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
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-4 w-4 text-white" />
              </span>
            </button>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 sm:text-xs dark:bg-teal-500/20 dark:text-teal-200">
                <Sparkles className="h-3 w-3" />
                Level {levelInfo.level} · {levelInfo.title}
              </span>
              <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 sm:mt-1.5 sm:text-2xl dark:text-white">
                My Profile
              </h1>
              <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-300">
                Update your details, pick your favorite theme &amp; animations, and watch your owl grow.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 sm:px-4 sm:py-3 sm:text-right dark:border-teal-500/30 dark:bg-slate-800">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Your owl right now
            </p>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Phase {currentPhase.num}: {currentPhase.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {currentPhase.levelRange}
            </p>
          </div>
        </div>
      </section>

      {/* Owl growth */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Owl Growth Journey
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Earn XP to help your owl grow from an egg into a wise adult Great Horned Owl.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="flex h-[400px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-sm font-medium text-slate-700 sm:h-[460px] dark:text-slate-200">
              Loading your Great Horned Owl forest...
            </div>
          }
        >
          <OwlEvolution3D
            level={levelInfo.level}
            cosmeticId={rewards.equippedCosmetic}
            mode="timeline"
            reducedMotion={reducedMotion3D}
          />
        </Suspense>
      </section>

      {/* Customization Studio: Color Theme + Falling Animation */}
      <section className="hud-panel space-y-6 p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              <Palette className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Color Theme
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Choose a palette for the whole app.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-200">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: activeTheme.swatches[0] }}
            />
            Active: {activeTheme.name}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                  className={`cb-glass-card col-span-full flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition ${
                    isSelected
                      ? 'border-teal-600 bg-gradient-to-r from-sky-50/90 via-white/90 to-indigo-50/90 ring-2 ring-teal-500/25 dark:border-teal-400 dark:from-sky-900/40 dark:via-slate-800/80 dark:to-indigo-900/40'
                      : 'border-dashed border-sky-300/90 bg-gradient-to-r from-sky-50/70 via-white/75 to-indigo-50/70 hover:border-teal-500 dark:border-sky-500/40 dark:from-slate-800/75 dark:via-slate-800/60 dark:to-slate-800/45'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/85 shadow-sm"
                      style={{
                        background:
                          'radial-gradient(circle at 28% 22%, #ffffff 0%, #7dd3fc 48%, #0066d6 100%)',
                      }}
                    >
                      <Sparkles className="h-4 w-4 text-white drop-shadow-xs" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {theme.name}
                        </p>
                        {theme.badge && (
                          <span className="rounded-full bg-teal-600 px-2 py-0.5 font-game text-[10px] font-bold tracking-wide text-white">
                            {theme.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        Soft frosted cards with a light, airy look across the app.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      isSelected
                        ? 'bg-teal-700 text-white'
                        : 'border border-teal-300 bg-white/80 text-teal-800 dark:border-teal-500/40 dark:bg-slate-900/60 dark:text-teal-200'
                    }`}
                  >
                    {isSelected ? 'Active' : 'Apply'}
                  </span>
                </button>
              );
            }
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setColorTheme(theme.id)}
                aria-pressed={isSelected}
                className={`group flex flex-col items-start rounded-xl border-2 p-3.5 text-left transition ${
                  isSelected
                    ? 'border-dashed border-teal-600 bg-teal-50/90 shadow-xs dark:border-teal-400 dark:bg-teal-500/15'
                    : 'border-dashed border-slate-300/90 bg-slate-50/70 hover:border-teal-400 hover:bg-white dark:border-slate-600 dark:bg-slate-800/50 dark:hover:border-teal-500/60'
                }`}
              >
                <div className="mb-2.5 flex items-center gap-1.5">
                  <span
                    className="h-5 w-5 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: theme.swatches[0] }}
                  />
                  <span
                    className="h-5 w-5 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: theme.swatches[1] }}
                  />
                </div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {theme.name}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-300">
                  {theme.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Falling Animation */}
        <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
                <Wand2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Falling Animation
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  One effect at a time. Animations turn off when reduced motion is enabled.
                </p>
              </div>
            </div>

            {activeEffectId !== 'none' && !reducedMotion3D && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(['gentle', 'lively'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEffectIntensity(mode)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition ${
                      effectIntensity === mode
                        ? 'bg-teal-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            )}
          </div>

          {reducedMotion3D && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
              Reduced motion is currently enabled — turn on &ldquo;3D &amp; screen animations&rdquo; below to preview falling effects.
            </p>
          )}

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {FALLING_EFFECTS.map((effect) => {
              const isSelected = effect.id === activeEffectId;
              return (
                <button
                  key={effect.id}
                  type="button"
                  onClick={() => setFallingEffect(effect.id)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-3.5 rounded-xl border-2 p-3 text-left transition ${
                    isSelected
                      ? 'border-dashed border-teal-600 bg-teal-50/90 shadow-xs dark:border-teal-400 dark:bg-teal-500/15'
                      : 'border-dashed border-slate-300/90 bg-slate-50/70 hover:border-teal-400 hover:bg-white dark:border-slate-600 dark:bg-slate-800/50 dark:hover:border-teal-500/60'
                  }`}
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white font-game text-base font-bold shadow-2xs dark:border-slate-600 dark:bg-slate-900"
                    style={{ color: effect.badgeColor }}
                  >
                    {effect.badgeText}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {effect.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-300">
                      {effect.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile form */}
        <form onSubmit={handleSaveProfile} className="hud-panel space-y-4 p-4 shadow-xs sm:p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <UserRound className="h-5 w-5 text-teal-600 dark:text-teal-300" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                About Me
              </h2>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved!
              </span>
            )}
          </div>

          {/* Profile Picture Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-600 font-display text-sm font-bold text-white ring-2 ring-teal-500/30">
                {ecr.learner.avatarDataUrl ? (
                  <img
                    src={ecr.learner.avatarDataUrl}
                    alt={ecr.learner.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  ecr.learner.avatarInitials
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Profile picture
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Shown in the top-right corner of the app.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-teal-700"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{ecr.learner.avatarDataUrl ? 'Change' : 'Add photo'}</span>
              </button>
              {ecr.learner.avatarDataUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  aria-label="Remove profile picture"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {photoError && (
              <p className="w-full text-xs font-medium text-rose-600 dark:text-rose-400">
                {photoError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className={labelClass}>Full name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5">
              <span className={labelClass}>Nickname</span>
              <input
                type="text"
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5">
              <span className={labelClass}>Grade</span>
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1.5">
              <span className={labelClass}>Age</span>
              <input
                type="number"
                min={7}
                max={22}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className={labelClass}>School</span>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className={inputClass}
            />
          </label>

          <p className="rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            Your mentor:{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {ecr.learner.mentorName}
            </strong>
          </p>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            <Save className="h-4 w-4" />
            Save changes
          </button>
        </form>

        {/* Sound, Motion & Reset */}
        <section className="hud-panel flex flex-col justify-between gap-4 p-4 shadow-xs sm:p-6">
          <div className="space-y-3">
            <div className="border-b border-slate-200 pb-3 dark:border-slate-700">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Sound &amp; Motion
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                Fine-tune audio chimes and animation comfort.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Match device theme
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {followDeviceTheme
                      ? `On — Following device (${deviceThemeInfo.deviceSummary})`
                      : `Off — Using your custom pick (${activeTheme.name})`}
                  </p>
                </div>
              </div>
              <Toggle
                on={followDeviceTheme}
                onClick={() => setFollowDeviceTheme(!followDeviceTheme, isPwaMode)}
                label="Match device theme"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                {activeTheme.isDark ? (
                  <Moon className="h-5 w-5 text-teal-400" />
                ) : (
                  <Sun className="h-5 w-5 text-amber-500" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Quick dark mode
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeTheme.isDark
                      ? `On (${activeTheme.name}) — switch back to light anytime`
                      : 'Off — switch to Midnight Dark'}
                  </p>
                </div>
              </div>
              <Toggle
                on={activeTheme.isDark}
                onClick={toggleDarkTheme}
                label="Quick dark mode"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                {soundEnabled ? (
                  <Volume2 className="h-5 w-5 text-teal-600 dark:text-teal-300" />
                ) : (
                  <VolumeX className="h-5 w-5 text-slate-400" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sound effects
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chimes when you earn XP or finish a quest
                  </p>
                </div>
              </div>
              <Toggle
                on={soundEnabled}
                onClick={toggleSound}
                label="Sound effects"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-teal-600 dark:text-teal-300" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    3D &amp; screen animations
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {reducedMotion3D
                      ? 'Off — calmer, still pictures (pauses falling effects)'
                      : 'On — moving 3D worlds & falling effects'}
                  </p>
                </div>
              </div>
              <Toggle
                on={!reducedMotion3D}
                onClick={toggleReducedMotion3D}
                label="3D and screen animations"
              />
            </div>

            <div className="space-y-3.5 rounded-xl border border-slate-200 p-3.5 sm:p-4 dark:border-slate-700">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Glass &amp; Transparency
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Customize frosted depth across {activeTheme.name} &amp; all themes
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-teal-500/15 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:text-teal-300">
                  {!isGlassActiveForTheme
                    ? 'Off'
                    : glassTransparency <= 20
                    ? 'Solid'
                    : glassTransparency >= 80
                    ? 'Ultra'
                    : `${glassTransparency}%`}
                </span>
              </div>

              {/* Compact Live Preview Strip */}
              <div
                className="relative overflow-hidden rounded-xl border border-[var(--cb-border)] p-3"
                style={{
                  background: `linear-gradient(125deg, ${activeTheme.swatches[0]} 0%, ${activeTheme.swatches[1]} 100%)`,
                }}
              >
                <div
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: isGlassActiveForTheme
                      ? `color-mix(in srgb, var(--cb-surface) var(--cb-glass-surface-pct, 73%), transparent)`
                      : 'var(--cb-surface)',
                    backdropFilter: isGlassActiveForTheme
                      ? 'blur(var(--cb-glass-blur, 14px)) saturate(var(--cb-glass-sat, 165%))'
                      : 'none',
                    WebkitBackdropFilter: isGlassActiveForTheme
                      ? 'blur(var(--cb-glass-blur, 14px)) saturate(var(--cb-glass-sat, 165%))'
                      : 'none',
                    borderColor: isGlassActiveForTheme
                      ? 'rgba(255, 255, 255, 0.55)'
                      : 'var(--cb-border)',
                    color: 'var(--cb-text)',
                  }}
                >
                  <span className="truncate">
                    {activeTheme.name} ·{' '}
                    {isGlassActiveForTheme
                      ? GLASS_STYLE_OPTIONS.find((o) => o.id === glassStyle)?.label
                      : 'Classic Solid'}
                  </span>
                  <span className="shrink-0 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Live Preview
                  </span>
                </div>
              </div>

              {/* Toggle: Apply Glass to All Themes */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Apply glass to all themes
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeThemeId === 'liquid-glass'
                      ? 'Carry Transparent glass onto Sunset, Rose, Forest, Dark & more'
                      : glassOnAllThemes
                      ? `On — ${activeTheme.name} adapts with frosted glass`
                      : `Off — ${activeTheme.name} uses classic solid cards`}
                  </p>
                </div>
                <Toggle
                  on={glassOnAllThemes}
                  onClick={toggleGlassOnAllThemes}
                  label="Apply glass effect to all themes"
                />
              </div>

              {/* Transparency Level + Finish + Ambient Glow (active when glass is enabled) */}
              {isGlassActiveForTheme && (
                <div className="space-y-3 pt-0.5">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
                      <span>Transparency level</span>
                      <span className="font-semibold text-teal-700 dark:text-teal-300">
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
                      className="mt-2 h-2 w-full cursor-pointer accent-teal-600"
                    />
                    <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-1">
                      {(
                        [
                          { label: 'Less Glass', value: 15 },
                          { label: 'Balanced', value: 50 },
                          { label: 'More Glass', value: 85 },
                        ] as const
                      ).map((preset) => {
                        const active = Math.abs(glassTransparency - preset.value) <= 10;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setGlassTransparency(preset.value)}
                            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                              active
                                ? 'bg-teal-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Glass Finish Selector */}
                  <div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Glass finish
                    </p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {GLASS_STYLE_OPTIONS.map((opt) => {
                        const active = glassStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setGlassStyle(opt.id)}
                            aria-pressed={active}
                            className={`rounded-xl border px-2.5 py-2 text-left transition ${
                              active
                                ? 'border-teal-600 bg-teal-50/90 text-teal-900 ring-1 ring-teal-500/25 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-100'
                                : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-slate-700 hover:border-teal-400 dark:text-slate-200'
                            }`}
                          >
                            <p className="text-xs font-bold">{opt.label}</p>
                            <p className="text-[10px] opacity-75">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ambient Background Glow Toggle */}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2.5">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        Ambient background glow
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Soft color aura behind glass panels for extra depth
                      </p>
                    </div>
                    <Toggle
                      on={glassAmbientGlow}
                      onClick={toggleGlassAmbientGlow}
                      label="Ambient background glow"
                    />
                  </div>
                </div>
              )}
            </div>

            {!isPwaMode && (
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <PanelLeftClose className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Sidebar auto-hide timer
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sidebarAutoCloseMinutes === 0
                        ? 'Off — sidebar stays open until you close it'
                        : `Auto-closes after ${sidebarAutoCloseMinutes} minutes of inactivity`}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-1">
                  {SIDEBAR_TIMER_OPTIONS.map((opt) => {
                    const active = sidebarAutoCloseMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setSidebarAutoCloseMinutes(opt.value)}
                        className={`rounded-lg py-1.5 text-xs font-semibold transition ${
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

            {!isStandalonePwa && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Mobile App
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Install Career Buddy on your Home Screen or preview the mobile layout
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void requestInstallOrGuide()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Install</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPwaPreview(!isPwaPreview)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    <span>{isPwaPreview ? 'Exit Preview' : 'Preview'}</span>
                  </button>
                </div>
              </div>
            )}

            {role === 'learner' && (
              <>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 sm:p-4 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <Lightbulb className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Show helpful tips
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Gentle one-time tips when exploring a new room
                      </p>
                    </div>
                  </div>
                  <Toggle
                    on={onboarding?.hintsEnabled ?? true}
                    onClick={toggleHintsEnabled}
                    label="Show helpful tips"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <Compass className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Quick site tour
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Walk through the 4 main buttons and reset room tips
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={replayLearnerTour}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Replay Quick Tour</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
            <button
              type="button"
              onClick={logoutToHome}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400"
              >
                <RotateCcw className="h-4 w-4" />
                Start over (reset progress)
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm dark:border-rose-500/40 dark:bg-rose-950/40">
                <span className="font-medium text-rose-800 dark:text-rose-200">
                  Reset all quests and XP?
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
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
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
