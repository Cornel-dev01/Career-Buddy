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
} from 'lucide-react';
import {
  computeEcrMetrics,
  computeMomentumProgress,
  getLevelProgress,
  useMockStore,
} from '../../shared/store/mockStore';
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
  const metrics = computeEcrMetrics(ecr);
  const momentum = computeMomentumProgress(rewards);
  const levelInfo = getLevelProgress(rewards.totalPoints);
  const { emotionalMapping } = ecr.discovery;

  const handleSelect = (id: NavSectionId) => {
    setActiveSection(id);
    onSelectSection?.();
  };

  const getStageBadge = (stageId: ECRStageId): string => {
    switch (stageId) {
      case 'discovery':
        return 'Done';
      case 'diagnosis':
        return `${metrics.completedMicroTasks}/${metrics.totalMicroTasks} tasks`;
      case 'curriculum':
        return `${metrics.curriculumPercent}%`;
      case 'checkins':
        return `${ecr.checkins.consultations.length} logs`;
      case 'graduation':
        return `${metrics.unlockedBadges}/${metrics.totalBadges} badges`;
    }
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
          {/* Compact Player Avatar / Level Pill */}
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            title={`${ecr.learner.name} · ${isDoctor ? ecr.learner.grade : `Lv ${levelInfo.level} ${levelInfo.title}`}`}
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-teal-600 font-game text-xs font-bold text-white shadow-xs ring-2 ring-teal-500/30 transition hover:ring-teal-500"
          >
            {ecr.learner.avatarDataUrl ? (
              <img
                src={ecr.learner.avatarDataUrl}
                alt={ecr.learner.name}
                className="h-full w-full object-cover"
              />
            ) : isDoctor ? (
              ecr.learner.avatarInitials
            ) : (
              `L${levelInfo.level}`
            )}
          </button>

          <div className="h-px w-8 bg-[var(--cb-border)]" />

          {/* Quest Hub Icon */}
          <button
            type="button"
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
          <nav aria-label="ECR Stages" className="flex flex-col items-center gap-2">
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  title={`${stage.step}. ${stage.label} (${getStageBadge(stage.id)})`}
                  aria-label={`${stage.step}. ${stage.label}`}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                    isActive ? activeRailBtn : idleRailBtn
                  }`}
                >
                  <Icon className="h-5 w-5" />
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

          {/* Account Icon */}
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            title={`Profile & Settings · Lv ${levelInfo.level}`}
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
            <div className="mb-3 overflow-hidden rounded-xl border border-emerald-500/25 bg-[#dbe8df] dark:bg-[#1b2621]">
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
                  reducedMotion={rewards.reducedMotion3D}
                  className={rewards.reducedMotion3D ? 'w-full' : 'h-32 w-full'}
                />
              </Suspense>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-game text-sm font-bold ${
                isDoctor
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-teal-500/15 text-teal-400 ring-1 ring-teal-400/40'
              }`}
            >
              {isDoctor ? ecr.learner.avatarInitials : `L${levelInfo.level}`}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-slate-900">
                {ecr.learner.name}
              </p>
              <p className="truncate font-game text-[11px] font-semibold text-teal-500">
                {isDoctor
                  ? `${ecr.learner.grade} · ${ecr.learner.school}`
                  : levelInfo.title}
              </p>
            </div>
          </div>

          {!isDoctor && (
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between font-game text-[10px] font-semibold text-slate-400">
                <span>XP TO LV {levelInfo.level + 1}</span>
                <span className="text-cyan-400">
                  {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="xp-bar-glow h-full rounded-full bg-gradient-to-r from-teal-400 to-cyan-400 transition-all duration-500"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div className="rounded-xl bg-slate-50 px-2.5 py-2">
              <p className="font-game text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Confidence
              </p>
              <p className="mt-0.5 font-game text-sm font-bold text-emerald-500">
                {emotionalMapping.confidenceLevel}/10
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 px-2.5 py-2">
              <p className="font-game text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Calmness
              </p>
              <p className="mt-0.5 font-game text-sm font-bold text-cyan-500">
                {Math.max(1, 11 - emotionalMapping.anxietyLevel)}/10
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
            onClick={() => handleSelect('overview')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeSection === 'overview'
                ? activeNavClasses
                : 'border-transparent text-slate-600 hover:bg-white hover:text-slate-900'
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

          <nav aria-label="ECR Stages" className="space-y-1.5">
            {STAGE_ITEMS.map((stage) => {
              const Icon = stage.icon;
              const isActive = activeSection === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelect(stage.id)}
                  className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    isActive
                      ? activeNavClasses
                      : 'border-transparent text-slate-600 hover:border-slate-200/80 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                      isActive
                        ? activeStepClasses
                        : 'bg-slate-200/70 text-slate-600 group-hover:bg-slate-200'
                    }`}
                  >
                    {stage.step}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-sm font-semibold">
                        {stage.label}
                      </span>
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-65" />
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
        <div>
          <p className="mb-2 px-2 font-game text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Account
          </p>
          <button
            type="button"
            onClick={() => handleSelect('profile')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeSection === 'profile'
                ? activeNavClasses
                : 'border-transparent text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <UserCog className="h-4 w-4" />
              <span>Profile &amp; Settings</span>
            </span>
            <span className="rounded-full bg-teal-500/15 px-2 py-0.5 font-game text-[10px] font-bold text-teal-600 dark:text-teal-400">
              Lv {levelInfo.level}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Clinical Mentor Card */}
      <div
        className={`rounded-2xl border p-3.5 text-xs ${
          isDoctor
            ? 'border-indigo-200 bg-indigo-50/70 text-indigo-950'
            : 'border-teal-200/80 bg-teal-50/60 text-teal-950'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          {isDoctor ? (
            <>
              <Lock className="h-3.5 w-3.5 text-indigo-700" />
              <span>Doctor Confidentiality Active</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5 text-teal-700" />
              <span>Next Mentor Check-In</span>
            </>
          )}
        </div>
        {isDoctor ? (
          <p className="mt-1.5 leading-relaxed text-indigo-800/90">
            Confidential clinical notes in Discovery &amp; Check-ins are strictly hidden from Alex&apos;s Learner View.
          </p>
        ) : (
          <p className="mt-1.5 leading-relaxed text-teal-900/85">
            {ecr.checkins.nextScheduledSession.date} ·{' '}
            {ecr.checkins.nextScheduledSession.time} with {ecr.learner.mentorName}.
          </p>
        )}
      </div>
    </aside>
  );
};
