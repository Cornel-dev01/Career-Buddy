import React, { Suspense } from 'react';
import {
  LayoutDashboard,
  HeartPulse,
  Compass,
  BookOpenCheck,
  CalendarClock,
  Award,
  Lock,
  Sparkles,
  UserCog,
  Feather,
} from 'lucide-react';
import {
  computeEcrMetrics,
  computeMomentumProgress,
  getLevelProgress,
  useMockStore,
} from '../../shared/store/mockStore';
import {
  computeEffectivePlayerStats,
  computeStageUnlocks,
} from '../../shared/game/progressionEngine';
import { ECRStageId, NavSectionId } from '../../shared/types/ecr';

const OwlEvolution3D = React.lazy(() =>
  import('../../shared/components/three/OwlEvolution3D').then((m) => ({
    default: m.OwlEvolution3D,
  }))
);

interface SidebarNavProps {
  onSelectSection?: () => void;
  collapsed?: boolean;
}

interface StageNavMeta {
  id: ECRStageId;
  step: number;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STAGE_ITEMS: StageNavMeta[] = [
  {
    id: 'discovery',
    step: 1,
    label: 'About Me',
    subtitle: 'Interests & feelings',
    icon: HeartPulse,
  },
  {
    id: 'diagnosis',
    step: 2,
    label: 'Career Explorer',
    subtitle: 'Fun career matches',
    icon: Compass,
  },
  {
    id: 'curriculum',
    step: 3,
    label: 'My Learning Plan',
    subtitle: 'Step-by-step quests',
    icon: BookOpenCheck,
  },
  {
    id: 'checkins',
    step: 4,
    label: 'Mentor Check-In',
    subtitle: 'Chat & progress',
    icon: CalendarClock,
  },
  {
    id: 'graduation',
    step: 5,
    label: 'Trophy Case',
    subtitle: 'Badges & portfolio',
    icon: Award,
  },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  onSelectSection,
  collapsed = false,
}) => {
  const { activeSection, setActiveSection, ecr, rewards, role } = useMockStore();
  const momentum = computeMomentumProgress(rewards);
  const levelInfo = getLevelProgress(rewards.totalPoints);
  const unlocks = computeStageUnlocks(ecr, rewards, role);
  const metrics = computeEcrMetrics(ecr);
  const effectiveStats = computeEffectivePlayerStats(
    ecr,
    rewards,
    metrics.curriculumPercent
  );
  const { emotionalMapping } = ecr.discovery;

  const handleSelect = (id: NavSectionId) => {
    setActiveSection(id);
    onSelectSection?.();
  };

  const getStageBadge = (stageId: ECRStageId): string => {
    return unlocks.stages[stageId].badgeText;
  };

  const isDoctor = role === 'doctor';
  const activeNavClasses = isDoctor
    ? 'bg-indigo-50 text-indigo-900 border-indigo-200 shadow-xs'
    : 'bg-teal-50 text-teal-900 border-teal-200 shadow-xs';
  const activeStepClasses = isDoctor
    ? 'bg-indigo-700 text-white'
    : 'bg-teal-700 text-white';

  if (collapsed) {
    const activeRailBtn = isDoctor
      ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
      : 'bg-teal-600 text-white border-teal-500 shadow-xs';
    const idleRailBtn =
      'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-teal-600 dark:hover:text-teal-300';

    return (
      <aside className="flex h-full flex-col items-center justify-between gap-4 px-2 py-4">
        <div className="flex flex-col items-center gap-3">
          {/* Compact Player Level / Character Hub (learner) or Doctor Avatar (doctor) */}
          <button
            type="button"
            data-tour="sidebar-character"
            onClick={() => handleSelect(isDoctor ? 'profile' : 'character')}
            title={
              isDoctor
                ? `${ecr.learner.name} · ${ecr.learner.grade} (Profile & Settings)`
                : `${ecr.learner.callsign || ecr.learner.name} · Lv ${levelInfo.level} Character Hub`
            }
            aria-label={
              isDoctor
                ? 'Open Profile and Settings'
                : `Open Character Hub (Level ${levelInfo.level})`
            }
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl font-game text-xs font-bold text-white shadow-xs transition ${
              isDoctor
                ? `bg-indigo-600 ring-2 ${
                    activeSection === 'profile'
                      ? 'ring-indigo-500 ring-offset-2 ring-offset-[var(--cb-surface-alt)]'
                      : 'ring-indigo-500/30 hover:ring-indigo-500'
                  }`
                : `bg-teal-600 ring-2 ${
                    activeSection === 'character'
                      ? 'ring-teal-500 ring-offset-2 ring-offset-[var(--cb-surface-alt)]'
                      : 'ring-teal-500/30 hover:ring-teal-500'
                  }`
            }`}
          >
            {ecr.learner.avatarDataUrl ? (
              <span className="block h-full w-full overflow-hidden rounded-xl">
                <img
                  src={ecr.learner.avatarDataUrl}
                  alt={ecr.learner.name}
                  className="h-full w-full object-cover"
                />
              </span>
            ) : isDoctor ? (
              ecr.learner.avatarInitials
            ) : (
              `L${levelInfo.level}`
            )}
            {!isDoctor && ecr.learner.avatarDataUrl && (
              <span className="absolute -bottom-1 -right-1 flex h-4 min-w-[18px] items-center justify-center rounded-full bg-teal-600 px-1 font-game text-[8px] font-bold leading-none text-white ring-2 ring-[var(--cb-surface-alt)]">
                L{levelInfo.level}
              </span>
            )}
          </button>

          <div className="h-px w-8 bg-[var(--cb-border)]" />

          {/* Quest Hub Icon */}
          <button
            type="button"
            data-tour="sidebar-world-map"
            onClick={() => handleSelect('overview')}
            title={`My World Map · ${momentum.totalPoints} XP`}
            aria-label="My World Map"
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
              activeSection === 'overview' ? activeRailBtn : idleRailBtn
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
          </button>

          <div className="h-px w-8 bg-[var(--cb-border)]" />

          {/* 5 Quest Stage Icons */}
          <nav
            aria-label="ECR Stages"
            data-tour="sidebar-stages"
            className="flex flex-col items-center gap-2"
          >
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              const unlocked = unlocks.stages[stage.id].unlocked;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  title={
                    unlocked
                      ? `${stage.step}. ${stage.label} (${getStageBadge(stage.id)})`
                      : `${stage.step}. ${stage.label} — Locked: ${unlocks.stages[stage.id].reason}`
                  }
                  aria-label={`${stage.step}. ${stage.label}`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                    isActive
                      ? activeRailBtn
                      : !unlocked
                      ? 'border-transparent text-[var(--cb-text-muted)] opacity-55 hover:opacity-80'
                      : idleRailBtn
                  }`}
                >
                  {unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full font-game text-[9px] font-bold shadow-2xs ${
                      isActive
                        ? 'bg-[var(--cb-surface)] text-teal-700 dark:text-teal-300'
                        : 'bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)]'
                    }`}
                  >
                    {stage.step}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="h-px w-8 bg-[var(--cb-border)]" />

          {/* Character Hub Icon (Learners only) */}
          {!isDoctor && (
            <button
              type="button"
              data-tour="sidebar-character-link"
              onClick={() => handleSelect('character')}
              title={`Character Hub · Lv ${levelInfo.level}`}
              aria-label="Character Hub"
              className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                activeSection === 'character' ? activeRailBtn : idleRailBtn
              }`}
            >
              <Feather className="h-5 w-5" />
            </button>
          )}

          {/* Account Icon */}
          <button
            type="button"
            data-tour="sidebar-profile"
            onClick={() => handleSelect('profile')}
            title="Profile & Settings"
            aria-label="Profile and Settings"
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
              activeSection === 'profile' ? activeRailBtn : idleRailBtn
            }`}
          >
            <UserCog className="h-5 w-5" />
          </button>
        </div>

        {/* Bottom Check-In / Confidentiality Icon */}
        <button
          type="button"
          onClick={() => handleSelect('checkins')}
          title={
            isDoctor
              ? 'Doctor Confidentiality Active'
              : `Next Mentor Check-In: ${ecr.checkins.nextScheduledSession.date} · ${ecr.checkins.nextScheduledSession.time}`
          }
          aria-label={isDoctor ? 'Doctor Confidentiality Active' : 'Next Mentor Check-In'}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
            isDoctor
              ? 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
              : 'border-teal-200/80 bg-teal-50/70 text-teal-700 hover:bg-teal-100 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300'
          }`}
        >
          {isDoctor ? <Lock className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-5">
        {/* Player / Companion 3D Card */}
        <div className="hud-panel overflow-hidden p-4 shadow-xs">
          {!isDoctor && (
            <div className="mb-3 overflow-hidden rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)]">
              <Suspense
                fallback={
                  <div className="flex h-32 items-center justify-center text-xs text-teal-700 dark:text-teal-300">
                    Loading Owl Stage...
                  </div>
                }
              >
                <OwlEvolution3D
                  mode="card"
                  level={levelInfo.level}
                  cosmeticId={rewards.equippedCosmetic}
                  reducedMotion={rewards.reducedMotion3D}
                  className={rewards.reducedMotion3D ? 'w-full' : 'h-32 w-full'}
                />
              </Suspense>
            </div>
          )}

          <button
            type="button"
            data-tour="sidebar-character"
            onClick={() => handleSelect(isDoctor ? 'profile' : 'character')}
            aria-label={
              isDoctor
                ? 'Open Profile and Settings'
                : `Open Character Hub (Level ${levelInfo.level})`
            }
            title={isDoctor ? 'Profile & Settings' : 'Open Character Hub'}
            className="flex w-full items-center gap-3 rounded-xl text-left transition hover:opacity-90"
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-game text-sm font-bold ${
                isDoctor
                  ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'bg-teal-500/15 text-teal-600 ring-1 ring-teal-400/40 dark:text-teal-300'
              }`}
            >
              {isDoctor ? ecr.learner.avatarInitials : `L${levelInfo.level}`}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                {ecr.learner.name}
              </p>
              <p className="truncate font-game text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                {isDoctor
                  ? `${ecr.learner.grade} · ${ecr.learner.school}`
                  : `${levelInfo.title} · Customize →`}
              </p>
            </div>
          </button>

          {!isDoctor && (
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between font-game text-[10px] font-semibold text-slate-500">
                <span>
                  {levelInfo.isMaxLevel
                    ? 'LV 20 · MAX LEVEL'
                    : `XP TO LV ${levelInfo.level + 1}`}
                </span>
                <span className="text-teal-600 dark:text-cyan-400">
                  {levelInfo.isMaxLevel
                    ? 'MAX'
                    : `${levelInfo.currentLevelXp}/${levelInfo.nextLevelXp}`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)]">
                <div
                  className="xp-bar-glow h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 transition-all duration-500"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[var(--cb-border)] pt-3">
            <div
              className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2"
              title={
                isDoctor
                  ? 'Clinical self-reported confidence gauge'
                  : `Confidence (ATK): ${effectiveStats.atk.effectiveValue}/100 (Base ${effectiveStats.atk.baseValue})`
              }
            >
              <p className="flex items-center justify-between font-game text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                <span>{isDoctor ? 'Confidence' : 'ATK'}</span>
                {!isDoctor && effectiveStats.atk.delta !== 0 && (
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      effectiveStats.atk.delta > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                )}
              </p>
              <p className="mt-0.5 font-game text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {isDoctor
                  ? `${emotionalMapping.confidenceLevel}/10`
                  : `${effectiveStats.atk.effectiveValue}/100`}
              </p>
            </div>
            <div
              className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2"
              title={
                isDoctor
                  ? 'Clinical calmness gauge derived from anxiety check-in'
                  : `Calmness (DEF): ${effectiveStats.def.effectiveValue}/100 (Base ${effectiveStats.def.baseValue})`
              }
            >
              <p className="flex items-center justify-between font-game text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                <span>{isDoctor ? 'Calmness' : 'DEF'}</span>
                {!isDoctor && effectiveStats.def.delta !== 0 && (
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      effectiveStats.def.delta > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                )}
              </p>
              <p className="mt-0.5 font-game text-sm font-bold text-cyan-600 dark:text-cyan-400">
                {isDoctor
                  ? `${Math.max(1, 11 - emotionalMapping.anxietyLevel)}/10`
                  : `${effectiveStats.def.effectiveValue}/100`}
              </p>
            </div>
          </div>
        </div>

        {/* Overview Button */}
        <div>
          <p className="mb-2 px-2 font-game text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quest Hub
          </p>
          <button
            type="button"
            data-tour="sidebar-world-map"
            onClick={() => handleSelect('overview')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeSection === 'overview'
                ? activeNavClasses
                : 'border-transparent text-slate-600 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-slate-900 dark:hover:bg-[var(--cb-surface-muted)] dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="h-4 w-4" />
              <span>My World Map</span>
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 font-game text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80">
              {momentum.totalPoints} XP
            </span>
          </button>
        </div>

        {/* 5-Stage Quest Journey Navigation */}
        <div>
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="font-game text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quest Stages
            </p>
          </div>

          <nav aria-label="ECR Stages" data-tour="sidebar-stages" className="space-y-1.5">
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              const unlocked = unlocks.stages[stage.id].unlocked;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  title={unlocked ? stage.subtitle : unlocks.stages[stage.id].reason}
                  className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    isActive
                      ? activeNavClasses
                      : !unlocked
                      ? 'border-transparent text-slate-500 opacity-65 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)]/70 dark:hover:bg-[var(--cb-surface-muted)]/70'
                      : 'border-transparent text-slate-600 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-slate-900 dark:hover:bg-[var(--cb-surface-muted)] dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                      isActive
                        ? activeStepClasses
                        : !unlocked
                        ? 'bg-slate-200/60 text-slate-500 dark:bg-slate-800/70'
                        : 'bg-slate-200/70 text-slate-600 group-hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-slate-700'
                    }`}
                  >
                    {unlocked ? stage.step : <Lock className="h-3.5 w-3.5" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-sm font-semibold">
                        {stage.label}
                      </span>
                      {unlocked ? (
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-65" />
                      ) : (
                        <Lock className="h-3 w-3 shrink-0 opacity-60" />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] text-slate-500">
                        {stage.subtitle}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                        {getStageBadge(stage.id)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account Section */}
        <div className="space-y-1.5">
          <p className="mb-2 px-2 font-game text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Account
          </p>
          {!isDoctor && (
            <button
              type="button"
              data-tour="sidebar-character-link"
              onClick={() => handleSelect('character')}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeSection === 'character'
                  ? activeNavClasses
                  : 'border-transparent text-slate-600 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-slate-900 dark:hover:bg-[var(--cb-surface-muted)] dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Feather className="h-4 w-4" />
                <span>Character Hub</span>
              </span>
              <span className="rounded-full bg-teal-500/15 px-2 py-0.5 font-game text-[10px] font-bold text-teal-600 dark:text-teal-400">
                Lv {levelInfo.level}
              </span>
            </button>
          )}
          <button
            type="button"
            data-tour="sidebar-profile"
            onClick={() => handleSelect('profile')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeSection === 'profile'
                ? activeNavClasses
                : 'border-transparent text-slate-600 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-slate-900 dark:hover:bg-[var(--cb-surface-muted)] dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <UserCog className="h-4 w-4" />
              <span>Profile &amp; Settings</span>
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Clinical Mentor Card */}
      <div
        className={`rounded-2xl border p-3.5 text-xs ${
          isDoctor
            ? 'border-indigo-200 bg-indigo-50/70 text-indigo-950 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-100'
            : 'border-teal-200/80 bg-teal-50/60 text-teal-950 dark:border-teal-500/35 dark:bg-teal-500/10 dark:text-teal-100'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          {isDoctor ? (
            <>
              <Lock className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-300" />
              <span>Doctor Confidentiality Active</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
              <span>Next Mentor Check-In</span>
            </>
          )}
        </div>
        {isDoctor ? (
          <p className="mt-1.5 leading-relaxed text-indigo-800 dark:text-indigo-200">
            Confidential clinical notes &amp; A2A doctor-only alerts are strictly hidden from {ecr.learner.preferredName}&apos;s Learner View.
          </p>
        ) : (
          <p className="mt-1.5 leading-relaxed text-teal-900 dark:text-teal-200">
            {ecr.checkins.nextScheduledSession.date
              ? `${ecr.checkins.nextScheduledSession.date} · ${ecr.checkins.nextScheduledSession.time} with ${ecr.learner.mentorName}.`
              : `Guided anytime by ${ecr.learner.mentorName}.`}
          </p>
        )}
      </div>
    </aside>
  );
};
