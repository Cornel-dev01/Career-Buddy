import React, { useState } from 'react';
import {
  GraduationCap,
  Wrench,
  Compass,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Sparkles,
  Lock,
} from 'lucide-react';
import {
  MILESTONE_POINTS,
  MODULE_TYPE_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import { computeStageUnlocks } from '../../../shared/game/progressionEngine';
import { RoadmapTrack } from '../../../shared/types/ecr';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';

const TRACKS: {
  id: RoadmapTrack;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  borderClass: string;
}[] = [
  {
    id: 'academic',
    label: 'Academic Goals',
    subtitle: 'Grades, subject lock-in & study habits',
    icon: GraduationCap,
    badgeClass: 'bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-200',
    borderClass: 'border-teal-200 bg-teal-50/40 dark:border-teal-500/30 dark:bg-teal-500/10',
  },
  {
    id: 'skills',
    label: 'Skill Modules',
    subtitle: 'Synced with 12-Month Growth Plan',
    icon: Wrench,
    badgeClass: 'bg-teal-100 text-teal-900',
    borderClass: 'border-teal-200 bg-teal-50/40',
  },
  {
    id: 'experiences',
    label: 'Real-World Experiences',
    subtitle: 'Clubs, competitions & shadowing',
    icon: Compass,
    badgeClass: 'bg-amber-100 text-amber-900',
    borderClass: 'border-amber-200 bg-amber-50/40',
  },
];

const QUARTERS = [
  { label: 'Q1 (Months 1–3)', months: [1, 2, 3] },
  { label: 'Q2 (Months 4–6)', months: [4, 5, 6] },
  { label: 'Q3 (Months 7–9)', months: [7, 8, 9] },
  { label: 'Q4 (Months 10–12)', months: [10, 11, 12] },
];

export const LivingRoadmapTimeline: React.FC = () => {
  const {
    ecr,
    rewards,
    role,
    toggleRoadmapMilestone,
    addPersonalRoadmapGoal,
    deletePersonalRoadmapGoal,
  } = useMockStore();
  const milestones = ecr.curriculum.roadmapMilestones;
  const unlocks = computeStageUnlocks(ecr, rewards, role);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalDetail, setGoalDetail] = useState('');
  const [goalMonth, setGoalMonth] = useState(7);
  const [goalTrack, setGoalTrack] = useState<RoadmapTrack>('experiences');

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    addPersonalRoadmapGoal({
      monthNumber: goalMonth,
      track: goalTrack,
      title: goalTitle,
      detail: goalDetail,
    });
    setGoalTitle('');
    setGoalDetail('');
  };

  const completedTotal = milestones.filter((m) => m.completed).length;

  return (
    <div className="space-y-6">
      {/* Add Personal Mini-Goal Bar */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Living 1-Year Roadmap · Add a Personal Mini-Goal
            </h2>
            <p className="text-xs text-slate-500">
              {completedTotal}/{milestones.length} milestones checked off across Academic, Skill, and Real-World tracks.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Synced with Course Modules
          </span>
        </div>

        <form
          onSubmit={handleAddGoal}
          className="mt-4 grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 md:grid-cols-12"
        >
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600">
              Mini-Goal Title
            </label>
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g., Shadow aunt's occupational therapist"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600">
              Note (Optional)
            </label>
            <input
              type="text"
              value={goalDetail}
              onChange={(e) => setGoalDetail(e.target.value)}
              placeholder="Quick reminder..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600">
              Track
            </label>
            <select
              value={goalTrack}
              onChange={(e) => setGoalTrack(e.target.value as RoadmapTrack)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
            >
              <option value="academic">Academic Goals</option>
              <option value="skills">Skill Modules</option>
              <option value="experiences">Real-World</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <label className="block text-[11px] font-semibold text-slate-600">
              Month
            </label>
            <select
              value={goalMonth}
              onChange={(e) => setGoalMonth(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-800"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  M{m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Goal
            </button>
          </div>
        </form>
      </section>

      {/* Stacked Mobile Quarter Cards (< 640px) — Zero Horizontal Scroll */}
      <section className="space-y-4 sm:hidden">
        {QUARTERS.map((q) => {
          const quarterItems = milestones
            .filter((m) => q.months.includes(m.monthNumber))
            .sort((a, b) => a.monthNumber - b.monthNumber);
          const qDone = quarterItems.filter((m) => m.completed).length;

          return (
            <div
              key={`mobile-${q.label}`}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  {q.label}
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {qDone}/{quarterItems.length} done
                </span>
              </div>

              {quarterItems.length === 0 ? (
                <p className="mt-3 text-center text-xs text-slate-400">
                  No milestones scheduled yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {quarterItems.map((ms) => {
                    const trackMeta =
                      TRACKS.find((t) => t.id === ms.track) ?? TRACKS[0];
                    const TrackIcon = trackMeta.icon;
                    const linkedMod = ms.linkedModuleId
                      ? ecr.curriculum.growthPlanModules.find(
                          (m) => m.id === ms.linkedModuleId
                        )
                      : undefined;
                    const quarterGate = linkedMod
                      ? unlocks.quarterUnlocks[linkedMod.quarter]
                      : undefined;
                    const isQuarterLocked = Boolean(
                      role === 'learner' &&
                        linkedMod &&
                        quarterGate &&
                        !quarterGate.unlocked
                    );
                    const pts = linkedMod
                      ? MODULE_TYPE_POINTS[linkedMod.type]
                      : MILESTONE_POINTS;
                    const rewardId = linkedMod
                      ? `module:${linkedMod.id}`
                      : `milestone:${ms.id}`;

                    return (
                      <div
                        key={`mobile-ms-${ms.id}`}
                        className={`rounded-xl border p-3 text-xs transition ${
                          isQuarterLocked
                            ? 'border-slate-200 bg-slate-100/75 opacity-70'
                            : ms.completed
                            ? 'border-emerald-200 bg-emerald-50/70'
                            : trackMeta.borderClass
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${trackMeta.badgeClass}`}
                          >
                            <TrackIcon className="h-3 w-3" />
                            {trackMeta.label}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-slate-500">
                            Month {ms.monthNumber}
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            disabled={isQuarterLocked}
                            title={
                              isQuarterLocked ? quarterGate?.reason : undefined
                            }
                            onClick={() => toggleRoadmapMilestone(ms.id)}
                            className="flex flex-1 items-start gap-2 text-left disabled:cursor-not-allowed"
                          >
                            {isQuarterLocked ? (
                              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            ) : ms.completed ? (
                              <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span
                              className={`font-semibold leading-snug ${
                                ms.completed
                                  ? 'text-emerald-950 line-through opacity-75'
                                  : 'text-slate-900'
                              }`}
                            >
                              {ms.title}
                            </span>
                          </button>

                          {ms.isPersonalGoal && (
                            <button
                              type="button"
                              onClick={() => deletePersonalRoadmapGoal(ms.id)}
                              aria-label="Remove personal mini-goal"
                              className="shrink-0 p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <p className="mt-1 pl-6 text-[11px] text-slate-500">
                          {isQuarterLocked ? quarterGate?.reason : ms.detail}
                        </p>
                        <div className="mt-2 pl-6">
                          <PointRewardPill
                            size="sm"
                            points={pts}
                            earned={rewards.rewardedTaskIds.includes(rewardId)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Gantt-Style Swimlane Board by Quarter & Track (sm+ viewports) */}
      <section className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:block">
        <div className="min-w-[820px] space-y-5">
          {/* Quarter Column Headers */}
          <div className="grid grid-cols-12 gap-3 border-b border-slate-200 pb-3">
            <div className="col-span-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Roadmap Track
            </div>
            <div className="col-span-9 grid grid-cols-4 gap-3">
              {QUARTERS.map((q) => (
                <div
                  key={q.label}
                  className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-center text-xs font-bold text-slate-700"
                >
                  {q.label}
                </div>
              ))}
            </div>
          </div>

          {/* 3 Track Swimlanes */}
          {TRACKS.map((track) => {
            const TrackIcon = track.icon;
            const trackItems = milestones.filter((m) => m.track === track.id);
            const trackDone = trackItems.filter((m) => m.completed).length;

            return (
              <div
                key={track.id}
                className="grid grid-cols-12 items-stretch gap-3 border-b border-slate-100 pb-5 last:border-b-0 last:pb-0"
              >
                {/* Track Title Cell */}
                <div className="col-span-3 flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${track.badgeClass}`}
                      >
                        <TrackIcon className="h-4 w-4" />
                      </span>
                      <span className="font-display text-sm font-bold text-slate-900">
                        {track.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">{track.subtitle}</p>
                  </div>
                  <p className="mt-3 text-[11px] font-semibold text-slate-600">
                    {trackDone}/{trackItems.length} completed
                  </p>
                </div>

                {/* 4 Quarter Gantt Cells */}
                <div className="col-span-9 grid grid-cols-4 gap-3">
                  {QUARTERS.map((q) => {
                    const cellMilestones = trackItems
                      .filter((m) => q.months.includes(m.monthNumber))
                      .sort((a, b) => a.monthNumber - b.monthNumber);

                    return (
                      <div
                        key={`${track.id}-${q.label}`}
                        className="flex flex-col gap-2 rounded-2xl border border-slate-200/70 bg-slate-50/40 p-2.5"
                      >
                        {cellMilestones.length === 0 ? (
                          <span className="my-auto text-center text-[11px] text-slate-400">
                            Open slot
                          </span>
                        ) : (
                          cellMilestones.map((ms) => {
                            const linkedMod = ms.linkedModuleId
                              ? ecr.curriculum.growthPlanModules.find(
                                  (m) => m.id === ms.linkedModuleId
                                )
                              : undefined;
                            const quarterGate = linkedMod
                              ? unlocks.quarterUnlocks[linkedMod.quarter]
                              : undefined;
                            const isQuarterLocked = Boolean(
                              role === 'learner' &&
                                linkedMod &&
                                quarterGate &&
                                !quarterGate.unlocked
                            );

                            return (
                            <div
                              key={ms.id}
                              className={`rounded-xl border p-2.5 text-xs transition ${
                                isQuarterLocked
                                  ? 'border-slate-200 bg-slate-100/75 opacity-70'
                                  : ms.completed
                                  ? 'border-emerald-200 bg-emerald-50/70'
                                  : track.borderClass
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <button
                                  type="button"
                                  disabled={isQuarterLocked}
                                  title={
                                    isQuarterLocked
                                      ? quarterGate?.reason
                                      : undefined
                                  }
                                  onClick={() => toggleRoadmapMilestone(ms.id)}
                                  className="flex flex-1 items-start gap-1.5 text-left disabled:cursor-not-allowed"
                                >
                                  {isQuarterLocked ? (
                                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                  ) : ms.completed ? (
                                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                  ) : (
                                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                  )}
                                  <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-500">
                                      Month {ms.monthNumber}
                                      {ms.isPersonalGoal
                                        ? ' · Personal'
                                        : isQuarterLocked
                                        ? ' · Locked Quarter'
                                        : ''}
                                    </span>
                                    <p
                                      className={`font-semibold leading-snug ${
                                        ms.completed
                                          ? 'text-emerald-950 line-through opacity-75'
                                          : 'text-slate-900'
                                      }`}
                                    >
                                      {ms.title}
                                    </p>
                                  </div>
                                </button>

                                {ms.isPersonalGoal && (
                                  <button
                                    type="button"
                                    onClick={() => deletePersonalRoadmapGoal(ms.id)}
                                    aria-label="Remove personal mini-goal"
                                    className="shrink-0 text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>

                              <p className="mt-1 pl-5 text-[10px] text-slate-500">
                                {isQuarterLocked ? quarterGate?.reason : ms.detail}
                              </p>
                              <div className="mt-2 pl-5">
                                {(() => {
                                  const pts = linkedMod
                                    ? MODULE_TYPE_POINTS[linkedMod.type]
                                    : MILESTONE_POINTS;
                                  const rewardId = linkedMod
                                    ? `module:${linkedMod.id}`
                                    : `milestone:${ms.id}`;
                                  return (
                                    <PointRewardPill
                                      size="sm"
                                      points={pts}
                                      earned={rewards.rewardedTaskIds.includes(rewardId)}
                                    />
                                  );
                                })()}
                              </div>
                            </div>
                          );
                          })
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
