import React from 'react';
import {
  LayoutDashboard,
  HeartPulse,
  Compass,
  BookOpenCheck,
  CalendarClock,
  Award,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  computeEcrMetrics,
  computeMomentumProgress,
  useMockStore,
} from '../../shared/store/mockStore';
import { ECRStageId, NavSectionId } from '../../shared/types/ecr';

interface SidebarNavProps {
  onSelectSection?: () => void;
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
    label: 'Discovery',
    subtitle: 'Intake & Emotional Map',
    icon: HeartPulse,
  },
  {
    id: 'diagnosis',
    step: 2,
    label: 'Diagnosis',
    subtitle: '4 Possibility Reports',
    icon: Compass,
  },
  {
    id: 'curriculum',
    step: 3,
    label: 'Curriculum',
    subtitle: '12-Mo Growth Plan',
    icon: BookOpenCheck,
  },
  {
    id: 'checkins',
    step: 4,
    label: 'Check-ins',
    subtitle: 'Hub & Roadmap Versions',
    icon: CalendarClock,
  },
  {
    id: 'graduation',
    step: 5,
    label: 'Year-End Toolkit',
    subtitle: 'Review, CV & Bursaries',
    icon: Award,
  },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({ onSelectSection }) => {
  const { activeSection, setActiveSection, ecr, rewards, role } = useMockStore();
  const metrics = computeEcrMetrics(ecr);
  const momentum = computeMomentumProgress(rewards);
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

  return (
    <aside className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-5">
        {/* Learner Snapshot Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                isDoctor
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-teal-100 text-teal-800'
              }`}
            >
              {ecr.learner.avatarInitials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-slate-900">
                {ecr.learner.name}
              </p>
              <p className="truncate text-xs text-slate-500">
                {ecr.learner.grade} · {ecr.learner.school}
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div className="rounded-xl bg-slate-50 px-2.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Confidence
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-emerald-700">
                {emotionalMapping.confidenceLevel}/10
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 px-2.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Anxiety
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-amber-700">
                {emotionalMapping.anxietyLevel}/10
              </p>
            </div>
          </div>
        </div>

        {/* Overview Button */}
        <div>
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Clinic Workspace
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
              <span>ECR Overview</span>
            </span>
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
              {momentum.rankPoints}/{momentum.rankCapacity} pts
            </span>
          </button>
        </div>

        {/* 5-Stage Electronic Career Record Navigation */}
        <div>
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              5-Stage ECR Journey
            </p>
            <span className="text-[11px] font-medium text-slate-400">Moodle Track</span>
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
