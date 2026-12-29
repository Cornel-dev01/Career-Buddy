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
  Inbox,
  Users,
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
  doctorLabel: string;
  doctorSubtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STAGE_ITEMS: StageNavMeta[] = [
  {
    id: 'discovery',
    step: 1,
    label: 'About Me',
    subtitle: 'Interests & feelings',
    doctorLabel: 'Discovery & Intake',
    doctorSubtitle: 'Interests & private notes',
    icon: HeartPulse,
  },
  {
    id: 'diagnosis',
    step: 2,
    label: 'Career Explorer',
    subtitle: 'Fun career matches',
    doctorLabel: 'Career Prescriptions',
    doctorSubtitle: 'Matched paths & tasks',
    icon: Compass,
  },
  {
    id: 'curriculum',
    step: 3,
    label: 'My Learning Plan',
    subtitle: 'Step-by-step quests',
    doctorLabel: 'Learning Plan',
    doctorSubtitle: 'Modules & subject fit',
    icon: BookOpenCheck,
  },
  {
    id: 'checkins',
    step: 4,
    label: 'Mentor Check-In',
    subtitle: 'Chat & progress',
    doctorLabel: 'Check-Ins & Notes',
    doctorSubtitle: 'Agenda & course correct',
    icon: CalendarClock,
  },
  {
    id: 'graduation',
    step: 5,
    label: 'Trophy Case',
    subtitle: 'Badges & portfolio',
    doctorLabel: 'Outcomes & CV',
    doctorSubtitle: 'Trends, portfolio & CV',
    icon: Award,
  },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  onSelectSection,
  collapsed = false,
}) => {
  const {
    activeSection,
    setActiveSection,
    ecr,
    rewards,
    role,
    mentorCaseload,
    mentorRequests,
    selectCaseloadStudent,
  } = useMockStore();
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
  const pendingInboxCount = (mentorRequests ?? []).filter(
    (r) => r.status === 'pending' || r.status === 'in_conversation'
  ).length;
  const activeNavClasses =
    'bg-teal-50 text-teal-900 border-teal-200 shadow-xs dark:bg-teal-500/15 dark:text-teal-200 dark:border-teal-500/35';
  const activeStepClasses = 'bg-teal-700 text-white';

  if (collapsed) {
    const activeRailBtn = 'bg-teal-700 text-white border-teal-600 shadow-xs';
    const idleRailBtn =
      'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-teal-700 dark:hover:text-teal-300';

    return (
      <aside className="flex h-full flex-col items-center justify-between gap-4 px-2 py-4">
        <div className="flex flex-col items-center gap-3">
          {/* Compact Player Level / Character Hub (learner) or Active Student Avatar (doctor) */}
          <button
            type="button"
            data-tour="sidebar-character"
            onClick={() => handleSelect(isDoctor ? 'discovery' : 'character')}
            title={
              isDoctor
                ? `Active Student: ${ecr.learner.name} · ${ecr.learner.grade}`
                : `${ecr.learner.callsign || ecr.learner.name} · Lv ${levelInfo.level} Character Hub`
            }
            aria-label={
              isDoctor
                ? `Active Student: ${ecr.learner.name}`
                : `Open Character Hub (Level ${levelInfo.level})`
            }
            className={`relative flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white shadow-xs ring-2 transition ${
              isDoctor
                ? activeSection === 'discovery'
                  ? 'ring-teal-500 ring-offset-2 ring-offset-[var(--cb-surface-alt)]'
                  : 'ring-teal-500/30 hover:ring-teal-500'
                : activeSection === 'character'
                ? 'font-game ring-teal-500 ring-offset-2 ring-offset-[var(--cb-surface-alt)]'
                : 'font-game ring-teal-500/30 hover:ring-teal-500'
            }`}
          >
            {!isDoctor && ecr.learner.avatarDataUrl ? (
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

          {/* Dashboard / Quest Hub Icon */}
          <button
            type="button"
            data-tour="sidebar-world-map"
            onClick={() => handleSelect('overview')}
            title={isDoctor ? 'Mentor Dashboard' : `My World Map · ${momentum.totalPoints} XP`}
            aria-label={isDoctor ? 'Mentor Dashboard' : 'My World Map'}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
              activeSection === 'overview' ? activeRailBtn : idleRailBtn
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
          </button>

          {isDoctor && (
            <button
              type="button"
              onClick={() => handleSelect('inbox')}
              title={`Human Mentor Inbox (${pendingInboxCount} active)`}
              aria-label="Human Mentor Inbox"
              className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                activeSection === 'inbox' ? activeRailBtn : idleRailBtn
              }`}
            >
              <Inbox className="h-5 w-5" />
              {pendingInboxCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-slate-950 shadow-2xs">
                  {pendingInboxCount}
                </span>
              )}
            </button>
          )}

          <div className="h-px w-8 bg-[var(--cb-border)]" />

          {/* 5 Stage Icons */}
          <nav
            aria-label="ECR Stages"
            data-tour="sidebar-stages"
            className="flex flex-col items-center gap-2"
          >
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              const unlocked = isDoctor || unlocks.stages[stage.id].unlocked;
              const label = isDoctor ? stage.doctorLabel : stage.label;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  title={
                    unlocked
                      ? `${stage.step}. ${label}`
                      : `${stage.step}. ${label} — Locked: ${unlocks.stages[stage.id].reason}`
                  }
                  aria-label={`${stage.step}. ${label}`}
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
                    className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold shadow-2xs ${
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
            title={isDoctor ? 'Mentor Profile & Themes' : 'Profile & Settings'}
            aria-label={isDoctor ? 'Mentor Profile and Themes' : 'Profile and Settings'}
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
          onClick={() => handleSelect(isDoctor ? 'discovery' : 'checkins')}
          title={
            isDoctor
              ? 'Confidential Mentor Notes Isolated'
              : `Next Check-In: ${ecr.checkins.nextScheduledSession.date} · ${ecr.checkins.nextScheduledSession.time}`
          }
          aria-label={isDoctor ? 'Confidential Mentor Notes Isolated' : 'Next Check-In'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200/80 bg-teal-50/70 text-teal-700 transition hover:bg-teal-100 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300"
        >
          {isDoctor ? <Lock className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-5">
        {/* Active Student Caseload Card (Doctor) OR Player / Companion 3D Card (Learner) */}
        {isDoctor ? (
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                <Users className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                Active Student
              </span>
              <span className="rounded-full bg-[var(--cb-surface-alt)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cb-text-muted)]">
                {(mentorCaseload ?? []).length} in caseload
              </span>
            </div>

            <div className="mt-2.5">
              <label htmlFor="sidebar-student-switcher" className="sr-only">
                Select student from caseload
              </label>
              <select
                id="sidebar-student-switcher"
                value={ecr.learner.id}
                onChange={(e) => selectCaseloadStudent(e.target.value)}
                className="w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] outline-none focus:border-teal-500"
              >
                {(mentorCaseload ?? []).map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.ecr.learner.name} · {entry.ecr.learner.grade}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--cb-border)] pt-3">
              <div className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                  Confidence
                </p>
                <p className="mt-0.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {emotionalMapping.confidenceLevel}/10
                </p>
              </div>
              <div className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                  Anxiety
                </p>
                <p className="mt-0.5 text-sm font-bold text-amber-700 dark:text-amber-300">
                  {emotionalMapping.anxietyLevel}/10
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="hud-panel overflow-hidden p-4 shadow-xs">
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

            <button
              type="button"
              data-tour="sidebar-character"
              onClick={() => handleSelect('character')}
              aria-label={`Open Character Hub (Level ${levelInfo.level})`}
              title="Open Character Hub"
              className="flex w-full items-center gap-3 rounded-xl text-left transition hover:opacity-90"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 font-game text-sm font-bold text-teal-600 ring-1 ring-teal-400/40 dark:text-teal-300">
                {`L${levelInfo.level}`}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-[var(--cb-text)]">
                  {ecr.learner.name}
                </p>
                <p className="truncate font-game text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                  {`${levelInfo.title} · Customize →`}
                </p>
              </div>
            </button>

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

            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[var(--cb-border)] pt-3">
              <div
                className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2"
                title={`Confidence (ATK): ${effectiveStats.atk.effectiveValue}/100 (Base ${effectiveStats.atk.baseValue})`}
              >
                <p className="flex items-center justify-between font-game text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                  <span>ATK</span>
                  {effectiveStats.atk.delta !== 0 && (
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        effectiveStats.atk.delta > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </p>
                <p className="mt-0.5 font-game text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {`${effectiveStats.atk.effectiveValue}/100`}
                </p>
              </div>
              <div
                className="rounded-xl bg-[var(--cb-surface-alt)] px-2.5 py-2"
                title={`Calmness (DEF): ${effectiveStats.def.effectiveValue}/100 (Base ${effectiveStats.def.baseValue})`}
              >
                <p className="flex items-center justify-between font-game text-[10px] font-semibold uppercase tracking-wider text-[var(--cb-text-muted)]">
                  <span>DEF</span>
                  {effectiveStats.def.delta !== 0 && (
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${
                        effectiveStats.def.delta > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </p>
                <p className="mt-0.5 font-game text-sm font-bold text-cyan-600 dark:text-cyan-400">
                  {`${effectiveStats.def.effectiveValue}/100`}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Overview & Mentor Inbox */}
        <div className="space-y-1.5">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
            {isDoctor ? 'Mentor Workspace' : 'Quest Hub'}
          </p>
          <button
            type="button"
            data-tour="sidebar-world-map"
            onClick={() => handleSelect('overview')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeSection === 'overview'
                ? activeNavClasses
                : 'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-[var(--cb-text)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="h-4 w-4" />
              <span>{isDoctor ? 'Mentor Dashboard' : 'My World Map'}</span>
            </span>
            {!isDoctor && (
              <span className="rounded-full bg-white/90 px-2 py-0.5 font-game text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80">
                {momentum.totalPoints} XP
              </span>
            )}
          </button>

          {isDoctor && (
            <button
              type="button"
              onClick={() => handleSelect('inbox')}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                activeSection === 'inbox'
                  ? activeNavClasses
                  : 'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-[var(--cb-text)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Inbox className="h-4 w-4" />
                <span>Mentor Requests</span>
              </span>
              {pendingInboxCount > 0 && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  {pendingInboxCount} open
                </span>
              )}
            </button>
          )}
        </div>

        {/* 5-Stage Journey Navigation */}
        <div>
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
              {isDoctor ? `Student ECR · ${ecr.learner.preferredName}` : 'Quest Stages'}
            </p>
          </div>

          <nav aria-label="ECR Stages" data-tour="sidebar-stages" className="space-y-1.5">
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              const unlocked = isDoctor || unlocks.stages[stage.id].unlocked;
              const label = isDoctor ? stage.doctorLabel : stage.label;
              const subtitle = isDoctor ? stage.doctorSubtitle : stage.subtitle;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  title={unlocked ? subtitle : unlocks.stages[stage.id].reason}
                  className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    isActive
                      ? activeNavClasses
                      : !unlocked
                      ? 'border-transparent text-[var(--cb-text-muted)] opacity-65 hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)]/70'
                      : 'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-[var(--cb-text)]'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                      isActive
                        ? activeStepClasses
                        : 'bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)] group-hover:text-[var(--cb-text)]'
                    }`}
                  >
                    {unlocked ? stage.step : <Lock className="h-3.5 w-3.5" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-sm font-semibold">
                        {label}
                      </span>
                      {unlocked ? (
                        <Icon className="h-3.5 w-3.5 shrink-0 opacity-65" />
                      ) : (
                        <Lock className="h-3 w-3 shrink-0 opacity-60" />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate text-[11px] text-[var(--cb-text-muted)]">
                        {subtitle}
                      </span>
                      {!isDoctor && (
                        <span className="shrink-0 text-[10px] font-semibold text-[var(--cb-text-muted)]">
                          {getStageBadge(stage.id)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account Section */}
        <div className="space-y-1.5">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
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
                  : 'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-[var(--cb-text)]'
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
                : 'border-transparent text-[var(--cb-text-muted)] hover:border-[var(--cb-border)] hover:bg-[var(--cb-surface)] hover:text-[var(--cb-text)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <UserCog className="h-4 w-4" />
              <span>{isDoctor ? 'Mentor Profile & Theme' : 'Profile & Settings'}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Confidentiality / Check-In Card */}
      <div className="rounded-2xl border border-teal-200/80 bg-teal-50/60 p-3.5 text-xs text-teal-950 dark:border-teal-500/35 dark:bg-teal-500/10 dark:text-teal-100">
        <div className="flex items-center gap-2 font-semibold">
          {isDoctor ? (
            <>
              <Lock className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
              <span>Confidentiality Guard Active</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
              <span>Next Mentor Check-In</span>
            </>
          )}
        </div>
        {isDoctor ? (
          <p className="mt-1.5 leading-relaxed text-teal-900 dark:text-teal-200">
            Private clinical notes &amp; A2A handoff logs remain strictly hidden from {ecr.learner.preferredName}&apos;s Learner View.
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
