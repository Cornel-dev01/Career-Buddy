import React, { Suspense, useState } from 'react';
import {
  Award,
  TrendingUp,
  Sparkles,
  BookOpenCheck,
  MessageSquareQuote,
  Compass,
  HeartHandshake,
  Microscope,
  Rocket,
  Lock,
  FolderKanban,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { AchievementBadge } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';

const TrophyVault3D = React.lazy(() =>
  import('../../../shared/components/three/TrophyVault3D').then((m) => ({
    default: m.TrophyVault3D,
  }))
);

const BADGE_ICONS: Record<
  AchievementBadge['iconName'],
  React.ComponentType<{ className?: string }>
> = {
  Compass,
  HeartHandshake,
  Sparkles,
  Microscope,
  Award,
  Rocket,
};

export const YearEndSummaryDashboard: React.FC = () => {
  const { ecr, rewards, role } = useMockStore();
  const { graduation, checkins, curriculum, diagnosis, learner } = ecr;
  const metrics = computeEcrMetrics(ecr);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = checkins.trendHistory;
  const firstPt = points[0];
  const lastPt = points[points.length - 1];

  // Aggregate reflections across Stages 2, 3, and 4
  const loggedReflections: {
    id: string;
    source: string;
    date: string;
    title: string;
    text: string;
  }[] = [
    ...diagnosis.reports.flatMap((rep) =>
      rep.assignedExplorationMicroTasks
        .filter((t) => t.learnerReflection)
        .map((t) => ({
          id: `ref-${t.id}`,
          source: `Stage 2 · ${rep.title}`,
          date: t.completedAt ?? 'Completed',
          title: t.title,
          text: t.learnerReflection!,
        }))
    ),
    ...curriculum.growthPlanModules
      .filter((m) => m.submittedReflection)
      .map((m) => ({
        id: `ref-${m.id}`,
        source: `Stage 3 · Month ${m.monthNumber}`,
        date: m.dueLabel,
        title: m.title,
        text: m.submittedReflection!,
      })),
    ...checkins.consultations.map((c) => ({
      id: `ref-${c.id}`,
      source: `Stage 4 · ${c.monthLabel}`,
      date: c.date,
      title: c.sessionTitle,
      text: c.learnerReflection,
    })),
  ];

  // SVG Chart dimensions
  const width = 640;
  const height = 220;
  const padX = 42;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const getX = (idx: number) =>
    points.length <= 1
      ? padX + plotW / 2
      : padX + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) => padY + ((10 - val) / 9) * plotH;

  const confidencePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.confidence)}`)
    .join(' ');

  const anxietyPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.anxiety)}`)
    .join(' ');

  const confidenceArea =
    points.length > 0
      ? `${confidencePath} L ${getX(points.length - 1)} ${padY + plotH} L ${getX(
          0
        )} ${padY + plotH} Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : lastPt;

  return (
    <div className="space-y-6">
      {/* 3D Achievement Trophy Vault */}
      <div className="no-print">
        <Suspense
          fallback={
            <div className="flex h-48 items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] font-game text-xs text-teal-600 dark:text-teal-300">
              Loading 3D Trophy Vault...
            </div>
          }
        >
          <TrophyVault3D
            achievements={graduation.achievements}
            reducedMotion={rewards.reducedMotion3D}
          />
        </Suspense>
      </div>

      {/* Celebratory Year-End Hero Banner */}
      <section className="no-print overflow-hidden rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] shadow-xs">
        <div className="bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-700 p-6 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  <Award className="h-3.5 w-3.5" />
                  Stage 5 · Trophy Case &amp; Career Toolkit
                </span>
                <StatusBadge status={graduation.status} />
                {role === 'doctor' && (
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                    Doctor Review Mode
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                {learner.preferredName}&apos;s {learner.grade} Growth &amp; Trophy Review
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-white/90">
                Celebrating your real quests, growing confidence, subject clarity, and an evidence-backed Career Toolkit.
              </p>
            </div>

            <div className="rounded-2xl bg-white/15 px-4 py-3 text-right text-white backdrop-blur-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                Year-End Readiness
              </p>
              <p className="font-display text-3xl font-bold text-white">
                {Math.min(100, Math.max(graduation.readinessScore, metrics.curriculumPercent))}%
              </p>
              <p className="text-[11px] text-white/85">
                {metrics.earnedXp} total XP earned
              </p>
            </div>
          </div>
        </div>

        {/* 4 Celebratory KPI Cards */}
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <BookOpenCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Modules Completed
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {metrics.completedModules}/{metrics.totalModules}
            </p>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              {metrics.curriculumPercent}% of 12-mo plan
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Confidence Growth
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {firstPt && lastPt ? (
                <>
                  {firstPt.confidence} → {lastPt.confidence}
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">/10</span>
                </>
              ) : (
                <>
                  {ecr.discovery.emotionalMapping.confidenceLevel}
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">/10</span>
                </>
              )}
            </p>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {firstPt && lastPt
                ? `Anxiety ${firstPt.anxiety} → ${lastPt.anxiety}/10`
                : `Current anxiety ${ecr.discovery.emotionalMapping.anxietyLevel}/10`}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <FolderKanban className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              Portfolio Artifacts
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {graduation.portfolioItems.length}
            </p>
            <p className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
              Mentor-reviewed builds
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <MessageSquareQuote className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Logged Reflections
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              {loggedReflections.length}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {metrics.unlockedBadges}/{metrics.totalBadges} milestone badges
            </p>
          </div>
        </div>
      </section>

      {/* Anxiety-to-Confidence SVG Growth Chart + Reflections Feed */}
      <div className="no-print grid gap-6 lg:grid-cols-12">
        {/* SVG Chart */}
        <section className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Anxiety-to-Confidence Growth Trajectory
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Hover or tap any month to inspect {learner.preferredName}&apos;s emotional milestone
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Confidence
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Anxiety
              </span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-56 w-full min-w-[460px]"
              role="img"
              aria-label="Anxiety to Confidence Growth Chart"
            >
              <defs>
                <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines (2, 4, 6, 8, 10) */}
              {[2, 4, 6, 8, 10].map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={width - padX}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-700/80"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padX - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[11px] dark:fill-slate-400"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Confidence Fill & Line */}
              {confidenceArea && <path d={confidenceArea} fill="url(#confGrad)" />}
              <path
                d={confidencePath}
                fill="none"
                stroke="#10B981"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Anxiety Line */}
              <path
                d={anxietyPath}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Data Points */}
              {points.map((pt, idx) => {
                const cx = getX(idx);
                const cyConf = getY(pt.confidence);
                const cyAnx = getY(pt.anxiety);
                const isActive = hoveredIdx === idx;
                return (
                  <g
                    key={pt.month}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onClick={() => setHoveredIdx(idx)}
                  >
                    <line
                      x1={cx}
                      y1={padY}
                      x2={cx}
                      y2={padY + plotH}
                      className={
                        isActive
                          ? 'stroke-slate-300 dark:stroke-slate-600'
                          : 'stroke-transparent'
                      }
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={cx}
                      cy={cyAnx}
                      r={isActive ? 6.5 : 4.5}
                      className="fill-white dark:fill-slate-900"
                      stroke="#F59E0B"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx={cx}
                      cy={cyConf}
                      r={isActive ? 6.5 : 4.5}
                      fill="#10B981"
                      className="stroke-white dark:stroke-slate-900"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={height - 4}
                      textAnchor="middle"
                      className={`text-[11px] font-semibold ${
                        isActive
                          ? 'fill-slate-900 dark:fill-white'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }`}
                    >
                      {pt.month}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {activePoint && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-2.5 text-xs">
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {activePoint.month} ({activePoint.moodLabel}):
                </span>{' '}
                <span className="text-slate-600 dark:text-slate-300">{activePoint.milestone}</span>
              </div>
              <div className="flex gap-3 font-semibold">
                <span className="text-emerald-700 dark:text-emerald-300">
                  Confidence {activePoint.confidence}/10
                </span>
                <span className="text-amber-700 dark:text-amber-300">
                  Anxiety {activePoint.anxiety}/10
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Logged Reflections Feed */}
        <section className="min-w-0 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Logged Reflections Archive
            </h2>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
              {loggedReflections.length} entries
            </span>
          </div>

          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {loggedReflections.map((ref) => (
              <div
                key={ref.id}
                className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                  <span>{ref.source}</span>
                  <span className="text-slate-500 dark:text-slate-400">{ref.date}</span>
                </div>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{ref.title}</p>
                <p className="mt-1 italic leading-relaxed text-slate-600 dark:text-slate-300">
                  &ldquo;{ref.text}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Achievements Row */}
      <section className="no-print rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          Unlocked Milestones &amp; Portfolio Badges
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {graduation.achievements.map((ach) => {
            const Icon = BADGE_ICONS[ach.iconName];
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 ${
                  ach.unlocked
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/35 dark:bg-emerald-500/15'
                    : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] opacity-80'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    ach.unlocked
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {ach.unlocked ? (
                    <Icon className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div className="text-xs">
                  <p className="font-display font-bold text-slate-900 dark:text-slate-100">
                    {ach.title}
                  </p>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-300">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
