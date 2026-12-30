import React from 'react';
import { Award, Lock, Sparkles, Star, Trophy } from 'lucide-react';
import {
  computeMomentumProgress,
  DISCOVERY_CARD_POINTS,
  MICRO_TASK_POINTS_BY_EFFORT,
  MILESTONE_POINTS,
  MODULE_TYPE_POINTS,
  useMockStore,
} from '../store/mockStore';

interface MomentumStatusWidgetProps {
  variant?: 'compact' | 'full';
}

export const MomentumStatusWidget: React.FC<MomentumStatusWidgetProps> = ({
  variant = 'full',
}) => {
  const { rewards } = useMockStore();
  const progress = computeMomentumProgress(rewards);
  const microTaskPointValues = Object.values(MICRO_TASK_POINTS_BY_EFFORT);
  const minMicroTaskPoints = Math.min(...microTaskPointValues);
  const maxMicroTaskPoints = Math.max(...microTaskPointValues);

  if (variant === 'compact') {
    return (
      <div
        className="hidden items-center gap-2.5 rounded-xl border border-teal-200/90 bg-teal-50 px-3 py-1.5 text-xs dark:border-teal-500/35 dark:bg-teal-500/15 xl:flex"
        title={`Career Momentum · ${progress.activeRankDisplay} (${progress.rankPoints}/${progress.rankCapacity} pts)`}
      >
        <div className="flex items-center gap-1 font-bold text-teal-700 dark:text-teal-300">
          <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <span>{progress.activeRankLabel}</span>
        </div>

        <div className="w-20">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-teal-200/80 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-500"
              style={{ width: `${progress.rankPercent}%` }}
            />
          </div>
        </div>

        <span className="font-semibold text-teal-700 dark:text-teal-300">
          {progress.rankPoints} / {progress.rankCapacity} pts
        </span>

        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
          <Star className="h-3 w-3 fill-amber-500 text-amber-600 dark:text-amber-400" />
          {progress.starsEarned}
        </span>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-xs">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Left: Active Rank & Progress Bar */}
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 ring-1 ring-teal-500/25 dark:bg-teal-500/15 dark:text-teal-300">
              <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Career Momentum · {progress.activeRankDisplay}
            </span>
            <span className="rounded-full bg-[var(--cb-surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--cb-text)]">
              {progress.totalPoints} total pts
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/35">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {progress.starsEarned} {progress.starsEarned === 1 ? 'Star' : 'Stars'} Earned
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display text-base font-bold text-[var(--cb-text)]">
              {progress.isChallengerUnlocked
                ? 'Challenger Milestone Mastered! Keep growing your Career Toolkit.'
                : `${progress.rankPoints} / ${progress.rankCapacity} pts toward ${
                    progress.isExplorerUnlocked ? 'Challenger' : 'Explorer'
                  } Badge`}
            </p>
            <span className="font-display text-sm font-bold text-teal-700 dark:text-teal-300">
              {progress.rankPercent}%
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)] ring-1 ring-[var(--cb-border)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progress.activeRankId === 'challenger'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-500'
                  : 'bg-gradient-to-r from-teal-600 to-emerald-500'
              }`}
              style={{ width: `${progress.rankPercent}%` }}
            />
          </div>

          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-300">
            <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              Growth Milestones:
            </span>
            <span>Intake Cards +{DISCOVERY_CARD_POINTS.hobbies}/+{DISCOVERY_CARD_POINTS.subjects}/+{DISCOVERY_CARD_POINTS.dreams} pts</span>
            <span>
              · Micro-Task +{minMicroTaskPoints}–{maxMicroTaskPoints} pts
            </span>
            <span>· LMS Modules +{MODULE_TYPE_POINTS.video}–{MODULE_TYPE_POINTS.side_project} pts</span>
            <span>· Roadmap +{MILESTONE_POINTS} pts</span>
          </p>
        </div>

        {/* Right: Rank Badges (Explorer ★ & Challenger ★★) */}
        <div className="grid shrink-0 grid-cols-2 gap-3 sm:min-w-[310px]">
          {/* Rank 1: Explorer (Beginner) */}
          <div
            className={`rounded-2xl border p-3.5 transition ${
              progress.isExplorerUnlocked
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-500/15'
                : 'border-teal-200 bg-teal-50/50 dark:border-teal-500/35 dark:bg-teal-500/12'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  progress.isExplorerUnlocked
                    ? 'bg-emerald-600 text-white'
                    : 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-200'
                }`}
              >
                {progress.isExplorerUnlocked ? (
                  <Award className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                <Star
                  className={`h-4 w-4 ${
                    progress.isExplorerUnlocked ? 'fill-amber-400' : 'opacity-30'
                  }`}
                />
              </span>
            </div>
            <p className="mt-2 font-display text-sm font-bold text-[var(--cb-text)]">
              Rank 1 · Explorer
            </p>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)] dark:text-slate-200">
              {progress.isExplorerUnlocked
                ? 'Unlocked (1 Star ★)'
                : `Beginner · ${rewards.beginnerCapacity} pts`}
            </p>
          </div>

          {/* Rank 2: Challenger */}
          <div
            className={`rounded-2xl border p-3.5 transition ${
              progress.isChallengerUnlocked
                ? 'border-indigo-400/50 bg-indigo-500/15'
                : progress.isExplorerUnlocked
                ? 'border-indigo-400/40 bg-[var(--cb-surface-alt)] dark:bg-slate-800/65'
                : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] dark:border-slate-700/80 dark:bg-slate-800/55'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                  progress.isChallengerUnlocked
                    ? 'bg-indigo-600 text-white'
                    : progress.isExplorerUnlocked
                    ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                    : 'bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)] dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {progress.isChallengerUnlocked ? (
                  <Trophy className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                <Star
                  className={`h-4 w-4 ${
                    progress.isChallengerUnlocked ? 'fill-amber-400' : 'opacity-30'
                  }`}
                />
                <Star
                  className={`h-4 w-4 ${
                    progress.isChallengerUnlocked ? 'fill-amber-400' : 'opacity-30'
                  }`}
                />
              </span>
            </div>
            <p className="mt-2 font-display text-sm font-bold text-[var(--cb-text)]">
              Rank 2 · Challenger
            </p>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)] dark:text-slate-200">
              {progress.isChallengerUnlocked
                ? 'Unlocked (2 Stars ★★)'
                : progress.isExplorerUnlocked
                ? `Active (${rewards.challengerCapacity} pts)`
                : `Unlocks at ${rewards.beginnerCapacity} pts`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
