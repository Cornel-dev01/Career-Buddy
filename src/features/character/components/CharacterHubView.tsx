import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  Cpu,
  Feather,
  Flame,
  Hammer,
  HeartHandshake,
  Leaf,
  Lock,
  Palette,
  Rocket,
  Save,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import {
  COMPANION_COSMETICS,
  computeEcrMetrics,
  getLevelProgress,
  useMockStore,
} from '../../../shared/store/mockStore';
import { computeEffectivePlayerStats } from '../../../shared/game/progressionEngine';
import {
  AERO_OWL_PRESETS,
  HERO_AVATAR_EMBLEMS,
  HERO_PLAYSTYLES,
  OWL_SPECIES_PROFILES,
  getPresetsForSpecies,
  resolveAeroOwlColors,
} from '../../../shared/game/aeroOwlPalette';
import type {
  OwlModuleStyleId,
  OwlSpeciesId,
  OwlWingPatternId,
} from '../../../shared/types/ecr';
import { getColorTheme } from '../../../shared/theme/themes';
import { getOwlGrowthPhase } from '../../../shared/components/three/owlGrowthPhases';
import { FocusHeartsBadge } from '../../../shared/components/FocusHeartsBadge';
import { MomentumStatusWidget } from '../../../shared/components/MomentumStatusWidget';
import { ActiveQuestBoard } from '../../overview/components/GameHubWidgets';
import { CharacterHubTourOverlay, RoomHintHotspot } from '../../onboarding';
import type { AeroOwlPreviewPose } from './AeroOwlPreview3D';
import type {
  AeroOwlColorPresetId,
  AeroOwlCustomColors,
  HeroAvatarEmblemId,
  HeroPlaystyleId,
} from '../../../shared/types/ecr';

const AeroOwlPreview3D = React.lazy(() =>
  import('./AeroOwlPreview3D').then((m) => ({
    default: m.AeroOwlPreview3D,
  }))
);

const OwlEvolution3D = React.lazy(() =>
  import('../../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

type CharacterHubTab = 'customize' | 'shop' | 'stats' | 'progress';

const PLAYSTYLE_ICONS: Record<
  HeroPlaystyleId,
  React.ComponentType<{ className?: string }>
> = {
  builder: Hammer,
  explorer: Compass,
  creator: Sparkles,
  helper: HeartHandshake,
};

const EMBLEM_ICONS: Record<
  HeroAvatarEmblemId,
  React.ComponentType<{ className?: string }>
> = {
  owl_crest: Feather,
  compass_star: Compass,
  circuit_spark: Cpu,
  palette_prism: Palette,
  bio_leaf: Leaf,
  rocket_wing: Rocket,
};

const COLOR_SLOTS: {
  key: keyof AeroOwlCustomColors;
  label: string;
  hint: string;
}[] = [
  { key: 'body', label: 'Body & Plumage', hint: 'Main feathers & hood' },
  { key: 'wingtips', label: 'Wingtips', hint: 'Secondary flight feathers' },
  { key: 'accent', label: 'Accent Trim', hint: 'Brows, collar & tips' },
  { key: 'coreGlow', label: 'Energy Core', hint: 'Backpack & headset glow' },
  { key: 'trailPrimary', label: 'Flight Trail 1', hint: 'Main wingtip ribbon' },
  { key: 'trailSecondary', label: 'Flight Trail 2', hint: 'Sparkle edge ribbon' },
];

export const CharacterHubView: React.FC = () => {
  const {
    ecr,
    rewards,
    appearance,
    resetCount,
    role,
    characterTourActive,
    updateLearnerProfile,
    purchaseCosmetic,
    equipCosmetic,
    setFeaturedAchievement,
    setActiveSection,
    replayCharacterTour,
  } = useMockStore();

  const [activeTab, setActiveTab] = useState<CharacterHubTab>('customize');
  const [pose, setPose] = useState<AeroOwlPreviewPose>('hover');
  const [showFineTune, setShowFineTune] = useState(false);

  const [callsign, setCallsign] = useState(ecr.learner.callsign ?? '');
  const [companionName, setCompanionName] = useState(
    ecr.learner.companionName ?? 'Aero-Owl'
  );
  const [heroMotto, setHeroMotto] = useState(ecr.learner.heroMotto ?? '');
  const [identitySaved, setIdentitySaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCallsign(ecr.learner.callsign ?? '');
    setCompanionName(ecr.learner.companionName ?? 'Aero-Owl');
    setHeroMotto(ecr.learner.heroMotto ?? '');
  }, [ecr.learner.callsign, ecr.learner.companionName, ecr.learner.heroMotto, resetCount]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const levelInfo = getLevelProgress(rewards.totalPoints);
  const owlPhase = getOwlGrowthPhase(levelInfo.level);
  const metrics = computeEcrMetrics(ecr);
  const effective = computeEffectivePlayerStats(
    ecr,
    rewards,
    metrics.curriculumPercent
  );

  const activeTheme = getColorTheme(appearance?.colorTheme);
  const owlAppearance = ecr.learner.owlAppearance ?? { species: 'great_horned', presetId: 'theme' };
  const activeSpecies: OwlSpeciesId =
    owlAppearance.species === 'barn_owl' ? 'barn_owl' : 'great_horned';
  const speciesProfile = OWL_SPECIES_PROFILES[activeSpecies];
  const visiblePresets = useMemo(
    () => getPresetsForSpecies(activeSpecies),
    [activeSpecies]
  );
  const resolvedColors = useMemo(
    () =>
      resolveAeroOwlColors(owlAppearance, {
        primaryHex: activeTheme.tokens.primary,
        accentHex: activeTheme.tokens.accent,
        isHalloween: activeTheme.id === 'halloween',
      }),
    [owlAppearance, activeTheme]
  );

  const coins = rewards.careerCoins ?? 25;
  const unlockedCosmetics = rewards.unlockedCosmetics ?? ['default'];
  const equippedCosmetic = rewards.equippedCosmetic ?? 'default';
  const equippedGearMeta =
    COMPANION_COSMETICS.find((c) => c.id === equippedCosmetic) ??
    COMPANION_COSMETICS[0];

  const featuredAchievement =
    ecr.graduation.achievements.find(
      (a) => a.id === ecr.graduation.featuredAchievementId && a.unlocked
    ) ?? ecr.graduation.achievements.find((a) => a.unlocked);

  const activePlaystyle = HERO_PLAYSTYLES.find(
    (p) => p.id === (ecr.learner.playstyle ?? 'explorer')
  );
  const activeEmblem = HERO_AVATAR_EMBLEMS.find(
    (e) => e.id === (ecr.learner.avatarEmblem ?? 'owl_crest')
  );
  const ActiveEmblemIcon = activeEmblem
    ? EMBLEM_ICONS[activeEmblem.id]
    : Feather;

  const handleSelectSpecies = (species: OwlSpeciesId) => {
    const nextDefaultModule: OwlModuleStyleId =
      species === 'barn_owl' ? 'sonar_dish' : 'standard';
    const nextDefaultPattern: OwlWingPatternId =
      species === 'barn_owl' ? 'stealth_edge' : 'barred';
    const nextPreset =
      species === 'barn_owl'
        ? owlAppearance.presetId === 'theme'
          ? 'theme'
          : 'moonlight_silver'
        : owlAppearance.presetId === 'theme'
        ? 'theme'
        : 'azure_sky';
    updateLearnerProfile({
      owlAppearance: {
        ...owlAppearance,
        species,
        presetId: nextPreset,
        moduleStyle: nextDefaultModule,
        wingPattern: nextDefaultPattern,
        customColors: undefined,
      },
    });
  };

  const handleSelectPreset = (presetId: AeroOwlColorPresetId) => {
    updateLearnerProfile({
      owlAppearance: {
        ...owlAppearance,
        species: activeSpecies,
        presetId,
        customColors: undefined,
      },
    });
  };

  const handleCustomColorChange = (
    slot: keyof AeroOwlCustomColors,
    hex: string
  ) => {
    updateLearnerProfile({
      owlAppearance: {
        ...owlAppearance,
        species: activeSpecies,
        presetId: owlAppearance.presetId,
        customColors: {
          ...owlAppearance.customColors,
          [slot]: hex,
        },
      },
    });
  };

  const handleResetSlotOverrides = () => {
    updateLearnerProfile({
      owlAppearance: {
        presetId: owlAppearance.presetId,
      },
    });
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    updateLearnerProfile({
      callsign: callsign.trim() || undefined,
      companionName: companionName.trim() || 'Aero-Owl',
      heroMotto: heroMotto.trim() || undefined,
    });
    setIdentitySaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setIdentitySaved(false);
      savedTimerRef.current = null;
    }, 2400);
  };

  const hasCustomOverrides =
    Boolean(owlAppearance.customColors) &&
    Object.keys(owlAppearance.customColors ?? {}).length > 0;

  const TABS: {
    id: CharacterHubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'customize', label: 'Customize Owl', icon: Palette },
    { id: 'shop', label: 'Gear Shop', icon: ShoppingBag },
    { id: 'stats', label: 'Stats & Hearts', icon: Swords },
    { id: 'progress', label: 'Progress & Badges', icon: Trophy },
  ];

  const STAT_ICONS = {
    atk: Swords,
    def: Shield,
    int: Sparkles,
    dex: Zap,
  } as const;

  return (
    <div className="space-y-4 sm:space-y-6">
      <CharacterHubTourOverlay
        onEnsureCustomizeTab={() => setActiveTab('customize')}
      />

      {!characterTourActive && (
        <RoomHintHotspot
          hintId="character"
          badge="Character tip"
          title="Try poses & explore all 4 tabs"
          description="Switch between Hover, Glide, and Perch under your owl preview, then use Customize Owl, Gear Shop, Stats & Hearts, and Progress & Badges below to make it yours."
        />
      )}

      {/* Persistent Flying Aero-Owl Showcase Banner */}
      <section className="hud-panel overflow-hidden p-3.5 shadow-xs sm:p-6">
        <div className="grid items-center gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Live Interactive 3D / 2D Flying Owl Preview */}
          <div data-tour="char-preview" className="space-y-3 lg:col-span-5">
            <Suspense
              fallback={
                <div className="flex h-[240px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] font-game text-xs font-semibold text-teal-600 dark:text-teal-300">
                  Loading Aero-Owl Preview...
                </div>
              }
            >
              <AeroOwlPreview3D
                level={levelInfo.level}
                cosmeticId={equippedCosmetic}
                owlAppearance={owlAppearance}
                colorThemeId={appearance?.colorTheme}
                pose={pose}
                naturalFeatherMode={Boolean(owlAppearance.naturalMode)}
                reducedMotion={rewards.reducedMotion3D}
              />
            </Suspense>

            {/* Pose & Feather Style Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { id: 'hover', label: 'Hover', icon: Sparkles },
                  { id: 'glide', label: 'Glide', icon: Wind },
                  { id: 'perch', label: 'Perch', icon: Feather },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = pose === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPose(item.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-game text-xs font-bold transition ${
                      active
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  updateLearnerProfile({
                    owlAppearance: {
                      ...owlAppearance,
                      naturalMode: !owlAppearance.naturalMode,
                    },
                  })
                }
                aria-pressed={Boolean(owlAppearance.naturalMode)}
                title="Toggle authentic brown & cream Great Horned Owl feathers"
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-game text-xs font-bold transition ${
                  owlAppearance.naturalMode
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-amber-500'
                }`}
              >
                <Feather className="h-3.5 w-3.5" />
                <span>Natural</span>
              </button>
            </div>
          </div>

          {/* Character Identity & Quick Status */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1 font-game text-xs font-bold text-teal-700 dark:text-teal-300">
                    <ActiveEmblemIcon className="h-3.5 w-3.5" />
                    Lv {levelInfo.level} · {levelInfo.title}
                  </span>
                  {activePlaystyle && (
                    <span className="rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--cb-text)]">
                      {activePlaystyle.label}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--cb-text)] sm:text-3xl">
                  {ecr.learner.callsign || ecr.learner.preferredName}&apos;s Character Hub
                </h1>
                <p className="text-sm text-[var(--cb-text-muted)] dark:text-slate-300">
                  Flying Companion:{' '}
                  <strong className="font-semibold text-[var(--cb-text)]">
                    {ecr.learner.companionName || 'Aero-Owl'}
                  </strong>{' '}
                  · Phase {owlPhase.num}: {owlPhase.name}
                </p>
                {ecr.learner.heroMotto && (
                  <p className="text-[13px] italic text-[var(--cb-text-muted)] dark:text-slate-300">
                    &ldquo;{ecr.learner.heroMotto}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 font-game text-xs font-bold text-amber-700 dark:text-amber-300">
                  <Coins className="h-3.5 w-3.5" />
                  {coins} Coins
                </span>
                {role === 'learner' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('customize');
                      replayCharacterTour();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-1.5 font-game text-xs font-bold text-[var(--cb-text)] transition hover:border-teal-400"
                  >
                    <Compass className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                    <span>Take a Quick Tour</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSection('curriculum')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 font-game text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Fly Map
                </button>
              </div>
            </div>

            {/* XP Progress Strip */}
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 dark:border-slate-700/80 dark:bg-slate-800/65">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold">
                <span className="text-[var(--cb-text)]">
                  {levelInfo.isMaxLevel
                    ? 'Max Level Reached!'
                    : `Level ${levelInfo.level} → Level ${levelInfo.level + 1}`}
                </span>
                <span className="font-game font-bold text-teal-700 dark:text-teal-200">
                  {levelInfo.isMaxLevel
                    ? `${rewards.totalPoints} XP`
                    : `${levelInfo.currentLevelXp} / ${levelInfo.nextLevelXp} XP (${levelInfo.percent}%)`}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)]">
                <div
                  className="xp-bar-glow h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
            </div>

            {/* Focus Hearts + Gear + Trophy Chips */}
            <div className="grid gap-3 sm:grid-cols-2">
              <FocusHeartsBadge variant="bar" />

              <div className="flex flex-col justify-center gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-3 text-[13px] dark:border-slate-700/80 dark:bg-slate-800/65">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--cb-text-muted)] dark:text-slate-300">Equipped Gear</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cb-text)]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: equippedGearMeta.accent }}
                    />
                    {equippedGearMeta.name}
                  </span>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="shrink-0 text-[var(--cb-text-muted)] dark:text-slate-300">Featured Trophy</span>
                  <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                    <Trophy className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {featuredAchievement
                        ? featuredAchievement.title
                        : 'Unlock in Stage 1'}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Anti-Overwhelm 4-Tab Navigation (Clean 2x2 Grid on Mobile) */}
      <nav
        data-tour="char-tabs"
        aria-label="Character Hub sections"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2 shadow-xs sm:flex sm:flex-wrap"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 py-2 font-game text-[13px] font-bold transition sm:px-4 ${
                active
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'border border-transparent bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400/50 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: CUSTOMIZE OWL */}
      {activeTab === 'customize' && (
        <div className="space-y-6">
          {/* Species & Build Selector (Free Switching Anytime!) */}
          <section data-tour="char-species" className="hud-panel space-y-4 p-4 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Choose Your Robotic Owl &amp; Build
                </h2>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-300">
                  Switch freely anytime — your owl model, build stats, and perks update on every map!
                </p>
              </div>
              <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 font-game text-xs font-bold text-teal-700 dark:text-teal-200">
                Active: {speciesProfile.shortName} · {speciesProfile.buildTitle}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {(['great_horned', 'barn_owl'] as OwlSpeciesId[]).map((sid) => {
                const prof = OWL_SPECIES_PROFILES[sid];
                const isActive = activeSpecies === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => handleSelectSpecies(sid)}
                    aria-pressed={isActive}
                    className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-4 text-left transition ${
                      isActive
                        ? 'border-teal-500 bg-teal-500/12 shadow-xs dark:bg-teal-500/15'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-extrabold text-[var(--cb-text)]">
                          {prof.name}
                        </p>
                        <p className="mt-0.5 font-game text-[13px] font-bold text-teal-700 dark:text-teal-200">
                          {prof.buildTitle} · {prof.statSummary}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 font-game text-xs font-bold uppercase ${
                          isActive
                            ? 'bg-teal-600 text-white'
                            : 'border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-100'
                        }`}
                      >
                        {isActive ? 'Equipped' : 'Select'}
                      </span>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-200">
                      {prof.buildTagline}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {sid === 'great_horned' ? (
                        <>
                          <span className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-200">
                            45m Heart Regen (−15m)
                          </span>
                          <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-700 dark:text-sky-200">
                            +20% Flight Speed
                          </span>
                          <span className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-200">
                            +2 Bonus Mission Coins
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="rounded-lg border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-xs font-bold text-violet-700 dark:text-violet-200">
                            +60% Sonar Detection
                          </span>
                          <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 text-xs font-bold text-cyan-800 dark:text-cyan-200">
                            1 Free Owl Insight Hint
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Species-Specific Robotic Module & Wing Pattern */}
            <div className="grid gap-4 border-t border-[var(--cb-border)] pt-4 sm:grid-cols-2">
              <div className="space-y-2.5">
                <p className="text-[13px] font-bold text-[var(--cb-text)]">
                  Robotic Module ({speciesProfile.shortName})
                </p>
                <div className="flex flex-wrap gap-2">
                  {speciesProfile.modules.map((mod) => {
                    const selected = (owlAppearance.moduleStyle ?? 'standard') === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() =>
                          updateLearnerProfile({
                            owlAppearance: { ...owlAppearance, moduleStyle: mod.id },
                          })
                        }
                        title={mod.hint}
                        aria-pressed={selected}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                          selected
                            ? 'border-teal-400 bg-teal-600 text-white shadow-xs'
                            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                        }`}
                      >
                        <span className="block text-[13px] font-bold">{mod.label}</span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            selected
                              ? 'text-white/95'
                              : 'text-[var(--cb-text-muted)] dark:text-slate-300'
                          }`}
                        >
                          {mod.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[13px] font-bold text-[var(--cb-text)]">
                  Wing Pattern
                </p>
                <div className="flex flex-wrap gap-2">
                  {speciesProfile.patterns.map((pat) => {
                    const activePat =
                      owlAppearance.wingPattern ??
                      (activeSpecies === 'barn_owl' ? 'minimal' : 'barred');
                    const selected = activePat === pat.id;
                    return (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() =>
                          updateLearnerProfile({
                            owlAppearance: { ...owlAppearance, wingPattern: pat.id },
                          })
                        }
                        title={pat.hint}
                        aria-pressed={selected}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                          selected
                            ? 'border-teal-400 bg-teal-600 text-white shadow-xs'
                            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                        }`}
                      >
                        <span className="block text-[13px] font-bold">{pat.label}</span>
                        <span
                          className={`mt-0.5 block text-xs ${
                            selected
                              ? 'text-white/95'
                              : 'text-[var(--cb-text-muted)] dark:text-slate-300'
                          }`}
                        >
                          {pat.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Color Presets + Fine Tune */}
            <section data-tour="char-colors" className="hud-panel space-y-5 p-4 shadow-xs sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Aero-Owl Colors &amp; Flight Trail
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--cb-text-muted)] dark:text-slate-300">
                  Changes apply live on both your 3D &amp; 2D flying maps!
                </p>
              </div>
              <span className="rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-200">
                {resolvedColors.isThemeSynced
                  ? `Synced: ${activeTheme.name}`
                  : hasCustomOverrides
                  ? 'Custom Palette'
                  : AERO_OWL_PRESETS.find((p) => p.id === owlAppearance.presetId)?.name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {visiblePresets.map((preset) => {
                const isSelected = owlAppearance.presetId === preset.id;
                const swatchColors =
                  preset.id === 'theme'
                    ? [activeTheme.tokens.primary, activeTheme.tokens.accent, '#fbbf24']
                    : [preset.colors.body, preset.colors.wingtips, preset.colors.accent];

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-start rounded-xl border-2 p-3.5 text-left transition ${
                      isSelected
                        ? 'border-teal-500 bg-teal-500/12 shadow-xs dark:bg-teal-500/15'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-1.5">
                      {swatchColors.map((hex, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded-full border border-white/40 shadow-2xs"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <p className="font-display text-sm font-bold leading-snug text-[var(--cb-text)]">
                      {preset.name}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-[var(--cb-text-muted)] dark:text-slate-300">
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Progressive disclosure: Fine-Tune Color Slots */}
            <div className="border-t border-[var(--cb-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowFineTune((v) => !v)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2 text-[13px] font-bold text-[var(--cb-text)] transition hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65"
                >
                  <Palette className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                  <span>
                    {showFineTune
                      ? 'Hide Fine-Tune Colors'
                      : 'Fine-Tune Individual Colors'}
                  </span>
                </button>

                {hasCustomOverrides && (
                  <button
                    type="button"
                    onClick={handleResetSlotOverrides}
                    className="text-[13px] font-semibold text-teal-700 hover:underline dark:text-teal-300"
                  >
                    Reset to preset
                  </button>
                )}
              </div>

              {showFineTune && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {COLOR_SLOTS.map((slot) => (
                    <label
                      key={slot.key}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 dark:border-slate-700/80 dark:bg-slate-800/65"
                    >
                      <div>
                        <p className="text-[13px] font-bold text-[var(--cb-text)]">
                          {slot.label}
                        </p>
                        <p className="text-xs text-[var(--cb-text-muted)] dark:text-slate-300">
                          {slot.hint}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs uppercase text-[var(--cb-text-muted)] dark:text-slate-200">
                          {resolvedColors[slot.key]}
                        </span>
                        <input
                          type="color"
                          value={resolvedColors[slot.key]}
                          onChange={(e) =>
                            handleCustomColorChange(slot.key, e.target.value)
                          }
                          aria-label={slot.label}
                          className="h-9 w-9 cursor-pointer rounded-lg border border-[var(--cb-border)] bg-transparent p-0.5"
                        />
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Hero Identity Form */}
          <section data-tour="char-identity" className="hud-panel space-y-5 p-4 shadow-xs sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[var(--cb-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Hero Identity
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--cb-text-muted)] dark:text-slate-300">
                  Personalize your name, companion &amp; crest.
                </p>
              </div>
              {identitySaved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved!
                </span>
              )}
            </div>

            <form onSubmit={handleSaveIdentity} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-[13px] font-semibold text-[var(--cb-text)]">
                  Hero Callsign
                </span>
                <input
                  type="text"
                  maxLength={28}
                  value={callsign}
                  onChange={(e) => setCallsign(e.target.value)}
                  placeholder="e.g. SkyPilot"
                  className="w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700/80 dark:bg-slate-800/75"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-semibold text-[var(--cb-text)]">
                  Flying Companion Name
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={companionName}
                  onChange={(e) => setCompanionName(e.target.value)}
                  placeholder="e.g. Zephyr or Dr Who's-Who"
                  className="w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700/80 dark:bg-slate-800/75"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[13px] font-semibold text-[var(--cb-text)]">
                  Hero Motto
                </span>
                <input
                  type="text"
                  maxLength={70}
                  value={heroMotto}
                  onChange={(e) => setHeroMotto(e.target.value)}
                  placeholder="One curious step every day!"
                  className="w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-sm text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700/80 dark:bg-slate-800/75"
                />
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                <Save className="h-4 w-4" />
                Save Hero Identity
              </button>
            </form>

            {/* Playstyle Picker */}
            <div className="space-y-2.5 border-t border-[var(--cb-border)] pt-4">
              <p className="text-[13px] font-bold text-[var(--cb-text)]">
                Playstyle Badge
              </p>
              <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2">
                {HERO_PLAYSTYLES.map((style) => {
                  const Icon = PLAYSTYLE_ICONS[style.id];
                  const active = (ecr.learner.playstyle ?? 'explorer') === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => updateLearnerProfile({ playstyle: style.id })}
                      aria-pressed={active}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-teal-500 bg-teal-500/12 dark:bg-teal-500/15'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                      }`}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: style.accent }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-[var(--cb-text)]">
                          {style.label}
                        </span>
                        <span className="block text-xs leading-snug text-[var(--cb-text-muted)] dark:text-slate-300">
                          {style.tagline}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Emblem Picker */}
            <div className="space-y-2.5 border-t border-[var(--cb-border)] pt-4">
              <p className="text-[13px] font-bold text-[var(--cb-text)]">
                Hero Emblem
              </p>
              <div className="grid grid-cols-2 gap-2.5 min-[380px]:grid-cols-3">
                {HERO_AVATAR_EMBLEMS.map((emblem) => {
                  const Icon = EMBLEM_ICONS[emblem.id];
                  const active =
                    (ecr.learner.avatarEmblem ?? 'owl_crest') === emblem.id;
                  return (
                    <button
                      key={emblem.id}
                      type="button"
                      onClick={() =>
                        updateLearnerProfile({ avatarEmblem: emblem.id })
                      }
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition ${
                        active
                          ? 'border-teal-500 bg-teal-500/12 dark:bg-teal-500/15'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                      <span className="text-xs font-bold leading-tight text-[var(--cb-text)]">
                        {emblem.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
          </div>
        </div>
      )}

      {/* TAB 2: GEAR SHOP (BUDDY SHOP) */}
      {activeTab === 'shop' && (
        <section className="hud-panel space-y-4 p-4 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Buddy Gear Shop
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--cb-text-muted)] dark:text-slate-300">
                Unlock accessories with Career Coins earned from quests — zero real money, ever!
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1 font-game text-xs font-bold text-amber-800 dark:text-amber-200">
              <Coins className="h-3.5 w-3.5" />
              {coins} Career Coins
            </span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {COMPANION_COSMETICS.map((item) => {
              const isUnlocked = unlockedCosmetics.includes(item.id);
              const isEquipped = equippedCosmetic === item.id;
              const canAfford = coins >= item.cost;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isEquipped
                      ? 'border-teal-500 bg-teal-500/12 shadow-xs dark:bg-teal-500/15'
                      : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] dark:border-slate-700/80 dark:bg-slate-800/65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[15px] font-bold text-[var(--cb-text)]">
                        {item.name}
                      </span>
                      <span
                        className="h-4 w-4 shrink-0 rounded-full ring-2 ring-white/50"
                        style={{ backgroundColor: item.accent }}
                      />
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-200">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-4">
                    {isEquipped ? (
                      <span className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-teal-400/40 bg-teal-500/20 font-game text-[13px] font-bold text-teal-700 dark:text-teal-200">
                        <Check className="h-4 w-4" />
                        Equipped on Owl
                      </span>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => equipCosmetic(item.id)}
                        className="min-h-[42px] w-full rounded-xl border border-teal-500/60 bg-teal-500/15 font-game text-[13px] font-bold text-teal-700 transition hover:bg-teal-500/25 dark:text-teal-200"
                      >
                        Equip Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => purchaseCosmetic(item.id)}
                        className={`min-h-[42px] w-full rounded-xl font-game text-[13px] font-bold transition ${
                          canAfford
                            ? 'bg-amber-500 text-slate-950 shadow-xs hover:bg-amber-400'
                            : 'cursor-not-allowed border border-[var(--cb-border)] bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)] dark:border-slate-600/80 dark:bg-slate-700/70 dark:text-slate-200'
                        }`}
                      >
                        {canAfford
                          ? `Unlock · ${item.cost} Coins`
                          : `Need ${item.cost - coins} more coins`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: STATS & HEARTS */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Live ATK / DEF / INT / DEX */}
            <section className="hud-panel p-4 shadow-xs sm:p-6">
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                Live Player Stats
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-300">
                {effective.summaryCopy}
              </p>

              <div className="mt-5 space-y-4">
                {effective.stats.map((st) => {
                  const Icon = STAT_ICONS[st.key];
                  return (
                    <div key={st.key} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold">
                        <span className="flex items-center gap-2 text-[var(--cb-text)]">
                          <Icon className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                          {st.label}
                        </span>
                        <span className="flex items-center gap-2 font-game font-bold">
                          <span className="text-xs font-medium text-[var(--cb-text-muted)] dark:text-slate-300">
                            Base {st.baseValue}
                          </span>
                          <span className="text-teal-700 dark:text-teal-200">
                            {st.effectiveValue}/100
                          </span>
                          {st.delta !== 0 && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs ${
                                st.delta > 0
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-200'
                                  : 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                              }`}
                            >
                              {st.delta > 0 ? `+${st.delta}` : st.delta}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="relative h-3 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)]">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${st.color} transition-all duration-500`}
                          style={{ width: `${Math.min(100, st.effectiveValue)}%` }}
                        />
                        {st.delta !== 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 w-0.5 bg-[var(--cb-text)]/50"
                            style={{
                              left: `${Math.min(99, Math.max(1, st.baseValue))}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Focus Hearts + Active Buffs & Debuffs */}
            <section className="hud-panel space-y-5 p-4 shadow-xs sm:p-6">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Focus Hearts &amp; Status Effects
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-300">
                  Hearts gently recharge over time — taking breaks helps you learn stronger!
                </p>
              </div>

              <FocusHeartsBadge variant="bar" />

              <div className="space-y-2.5">
                <p className="font-game text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)] dark:text-slate-300">
                  Active Buffs &amp; Tips
                </p>
                {effective.allEffects.length === 0 ? (
                  <p className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:border-slate-700/80 dark:bg-slate-800/65 dark:text-slate-200">
                    All steady! Complete a lesson with 100% accuracy or check in on your mood to activate bonus buffs.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {effective.allEffects.map((fx) => (
                      <div
                        key={fx.id}
                        className={`rounded-xl border p-3.5 text-[13px] ${
                          fx.tone === 'buff'
                            ? 'border-emerald-400/45 bg-emerald-500/12 text-emerald-900 dark:text-emerald-100'
                            : 'border-amber-400/50 bg-amber-500/12 text-amber-900 dark:text-amber-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span>{fx.label}</span>
                          <span className="font-game text-xs">{fx.statTag}</span>
                        </div>
                        <p className="mt-1 leading-relaxed opacity-95">{fx.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Career Momentum Status Widget */}
          <MomentumStatusWidget variant="full" />
        </div>
      )}

      {/* TAB 4: PROGRESS & BADGES */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          {/* Quick Stat Summary Row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: 'Level',
                value: `Lv ${levelInfo.level}`,
                sub: levelInfo.title,
                icon: Sparkles,
              },
              {
                label: 'Total XP',
                value: `${rewards.totalPoints}`,
                sub: levelInfo.isMaxLevel ? 'Max Level' : `${levelInfo.percent}% to next`,
                icon: Star,
              },
              {
                label: 'Streak',
                value: `${rewards.streakDays ?? 1}d`,
                sub: 'Steady explorer',
                icon: Flame,
              },
              {
                label: 'Badges',
                value: `${metrics.unlockedBadges}/${metrics.totalBadges}`,
                sub: 'Trophies earned',
                icon: Trophy,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="hud-panel p-4 shadow-xs"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cb-text-muted)] dark:text-slate-300">
                    <Icon className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                    <span>{card.label}</span>
                  </div>
                  <p className="mt-1.5 font-game text-xl font-bold text-[var(--cb-text)]">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--cb-text-muted)] dark:text-slate-300">
                    {card.sub}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Active Quests */}
          <ActiveQuestBoard />

          {/* 6-Stage Owl Growth Journey */}
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                6-Stage Owl Growth Journey
              </h2>
              <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-300">
                You&apos;re currently in Phase {owlPhase.num}: {owlPhase.name} ({owlPhase.levelRange}). Keep earning XP to evolve!
              </p>
            </div>
            <Suspense
              fallback={
                <div className="flex h-[360px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-sm font-medium text-[var(--cb-text-muted)]">
                  Loading your Great Horned Owl forest...
                </div>
              }
            >
              <OwlEvolution3D
                level={levelInfo.level}
                cosmeticId={equippedCosmetic}
                mode="timeline"
                reducedMotion={rewards.reducedMotion3D}
              />
            </Suspense>
          </section>

          {/* Earned Badges & Featured Showcase Trophy Selector */}
          <section className="hud-panel space-y-4 p-4 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Badges &amp; Showcase Trophy
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--cb-text-muted)] dark:text-slate-300">
                  Tap any unlocked badge to pin it to your Character Hub banner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('graduation')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-1.5 text-xs font-bold text-teal-700 transition hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-teal-200"
              >
                <Award className="h-4 w-4" />
                Open Trophy Case →
              </button>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {ecr.graduation.achievements.map((ach) => {
                const isPinned = featuredAchievement?.id === ach.id && ach.unlocked;
                return (
                  <button
                    key={ach.id}
                    type="button"
                    disabled={!ach.unlocked}
                    onClick={() => setFeaturedAchievement(ach.id)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                      isPinned
                        ? 'border-amber-400 bg-amber-500/12 shadow-xs dark:bg-amber-500/15'
                        : ach.unlocked
                        ? 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-amber-400 dark:border-slate-700/80 dark:bg-slate-800/65'
                        : 'cursor-not-allowed border-[var(--cb-border)] bg-[var(--cb-surface-alt)] opacity-90 dark:border-slate-700/70 dark:bg-slate-800/45'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          ach.unlocked
                            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                            : 'bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)] dark:bg-slate-700/80 dark:text-slate-300'
                        }`}
                      >
                        {ach.unlocked ? (
                          <Trophy className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </span>
                      {isPinned ? (
                        <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 font-game text-xs font-bold text-amber-800 dark:text-amber-200">
                          Pinned
                        </span>
                      ) : ach.unlocked ? (
                        <span className="text-xs font-semibold text-teal-700 dark:text-teal-200">
                          Pin trophy
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[var(--cb-text-muted)] dark:text-slate-300">
                          Locked
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 font-display text-[15px] font-bold text-[var(--cb-text)]">
                      {ach.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-200">
                      {ach.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
