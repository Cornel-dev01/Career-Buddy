import React, { useEffect } from 'react';
import {
  Award,
  Coins,
  Flame,
  Heart,
  HeartHandshake,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useMockStore } from '../store/mockStore';

export const MomentumCelebrationToast: React.FC = () => {
  const { celebration, role, dismissRewardCelebration } = useMockStore(
    useShallow((s) => ({
      celebration: s.rewards.lastCelebration,
      role: s.role,
      dismissRewardCelebration: s.dismissRewardCelebration,
    }))
  );

  useEffect(() => {
    if (!celebration || role !== 'learner') return;

    const timeoutId = window.setTimeout(dismissRewardCelebration, 7000);
    return () => window.clearTimeout(timeoutId);
  }, [celebration, dismissRewardCelebration, role]);

  if (!celebration || role !== 'learner') return null;

  const badge = celebration.newlyUnlockedBadge;
  const isLevelUp = Boolean(celebration.leveledUpTo);
  const isMilestone = Boolean(badge || isLevelUp);
  const isHeartRest = celebration.kind === 'heart_rest';
  const isHeartRestore = celebration.kind === 'heart_restore';

  return (
    <div
      key={celebration.id}
      role="status"
      aria-live="polite"
      className={`toast-pop-in pointer-events-auto absolute right-4 top-full z-50 mt-4 flex w-[calc(100vw-2rem)] max-w-md items-start justify-between gap-4 overflow-hidden rounded-2xl border bg-[var(--cb-surface)]/95 p-4 text-[var(--cb-text)] shadow-xl backdrop-blur-md transition ${
        isHeartRest
          ? 'border-amber-400/70 dark:border-amber-400/50'
          : isHeartRestore
            ? 'border-emerald-400/75 dark:border-emerald-400/50'
            : isMilestone
              ? 'border-amber-400/80 dark:border-amber-400/60'
              : 'border-teal-400/70 dark:border-teal-400/50'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${
            isHeartRest
              ? 'bg-amber-500/20 text-amber-700 ring-1 ring-amber-400/40 dark:text-amber-300'
              : isHeartRestore
                ? 'bg-emerald-500/20 text-emerald-700 ring-1 ring-emerald-400/40 dark:text-emerald-300'
                : isMilestone
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                  : 'bg-gradient-to-br from-teal-500 to-cyan-500 text-white'
          }`}
        >
          {isHeartRest ? (
            <Heart className="h-5 w-5" />
          ) : isHeartRestore ? (
            <HeartHandshake className="h-5 w-5" />
          ) : isLevelUp ? (
            <Trophy className="h-5 w-5" />
          ) : badge ? (
            <Award className="h-5 w-5" />
          ) : (
            <Sparkles className="h-5 w-5" />
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isLevelUp && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-game text-[11px] font-bold text-amber-900 ring-1 ring-amber-400/50 dark:bg-amber-400/20 dark:text-amber-300">
                LEVEL UP · LV {celebration.leveledUpTo}!
              </span>
            )}
            {celebration.comboMultiplier && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 font-game text-[11px] font-bold text-teal-800 ring-1 ring-teal-400/40 dark:bg-teal-500/20 dark:text-teal-300">
                <Flame className="h-3 w-3" />
                {celebration.comboMultiplier}x Bonus Boost!
              </span>
            )}
          </div>

          {isHeartRest ? (
            <>
              <p className="mt-0.5 font-game text-sm font-bold text-amber-800 dark:text-amber-300">
                -1 Focus Heart · Take a Breath
              </p>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                {celebration.sourceLabel}
              </p>
              {celebration.statusNote && (
                <p className="mt-1 text-[11px] font-semibold text-[var(--cb-text)]">
                  {celebration.statusNote}
                </p>
              )}
            </>
          ) : isHeartRestore ? (
            <>
              <p className="mt-0.5 font-game text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {celebration.sourceLabel}
              </p>
              {celebration.statusNote && (
                <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                  {celebration.statusNote}
                </p>
              )}
            </>
          ) : badge ? (
            <>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="font-game text-sm font-bold text-amber-700 dark:text-amber-300">
                  Rank Unlocked: {badge.title}!
                </p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  {Array.from({ length: badge.stars }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                    />
                  ))}
                  +{badge.stars}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                +{celebration.pointsAdded} XP from &ldquo;{celebration.sourceLabel}&rdquo;.
              </p>
              {celebration.statusNote && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {celebration.statusNote}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="mt-0.5 font-game text-sm font-bold text-teal-700 dark:text-teal-300">
                +{celebration.pointsAdded} XP Earned!
                {celebration.coinsAdded ? (
                  <span className="ml-2 inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-300">
                    <Coins className="h-3 w-3" />+{celebration.coinsAdded} Coins
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                {celebration.sourceLabel}
              </p>
              {celebration.statusNote && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {celebration.statusNote}
                </p>
              )}
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={dismissRewardCelebration}
        aria-label="Dismiss milestone notification"
        className="rounded-lg p-1 text-[var(--cb-text-muted)] transition hover:bg-[var(--cb-surface-muted)] hover:text-[var(--cb-text)]"
      >
        <X className="h-4 w-4" />
      </button>

      <div
        aria-hidden="true"
        className={`toast-sweep pointer-events-none absolute bottom-0 left-0 h-[2px] w-full ${
          isHeartRest
            ? 'bg-amber-400/80'
            : isHeartRestore
              ? 'bg-emerald-500/80'
              : isMilestone
                ? 'bg-amber-400/80'
                : 'bg-teal-500/80'
        }`}
      />
    </div>
  );
};
