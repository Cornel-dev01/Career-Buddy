import React, { useEffect } from 'react';
import { Award, Coins, Flame, Sparkles, Star, Trophy, X } from 'lucide-react';
import { useMockStore } from '../store/mockStore';

export const MomentumCelebrationToast: React.FC = () => {
  const { rewards, role, dismissRewardCelebration } = useMockStore();
  const celebration = rewards.lastCelebration;

  useEffect(() => {
    if (!celebration || role !== 'learner') return;

    const timeoutId = window.setTimeout(dismissRewardCelebration, 7000);
    return () => window.clearTimeout(timeoutId);
  }, [celebration, dismissRewardCelebration, role]);

  if (!celebration || role !== 'learner') return null;

  const badge = celebration.newlyUnlockedBadge;
  const isLevelUp = Boolean(celebration.leveledUpTo);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto absolute right-4 top-full z-50 mt-4 flex w-[calc(100vw-2rem)] max-w-md items-start justify-between gap-4 rounded-2xl border p-4 shadow-2xl backdrop-blur-md transition ${
        badge || isLevelUp
          ? 'border-amber-400/60 bg-slate-900/95 text-slate-100'
          : 'border-teal-400/50 bg-slate-900/95 text-slate-100'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            badge || isLevelUp
              ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
              : 'bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950'
          }`}
        >
          {isLevelUp ? (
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
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-game text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                LEVEL UP · LV {celebration.leveledUpTo}!
              </span>
            )}
            {celebration.comboMultiplier && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2 py-0.5 font-game text-[11px] font-bold text-teal-300 ring-1 ring-teal-400/40">
                <Flame className="h-3 w-3" />
                {celebration.comboMultiplier}x Bonus Boost!
              </span>
            )}
          </div>

          {badge ? (
            <>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="font-game text-sm font-bold text-amber-300">
                  Rank Unlocked: {badge.title}!
                </p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                  {Array.from({ length: badge.stars }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                    />
                  ))}
                  +{badge.stars}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                +{celebration.pointsAdded} XP from &ldquo;{celebration.sourceLabel}&rdquo;.
              </p>
            </>
          ) : (
            <>
              <p className="mt-0.5 font-game text-sm font-bold text-teal-300">
                +{celebration.pointsAdded} XP Earned!
                {celebration.coinsAdded ? (
                  <span className="ml-2 inline-flex items-center gap-1 text-xs text-yellow-300">
                    <Coins className="h-3 w-3" />+{celebration.coinsAdded} Coins
                  </span>
                ) : null}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                {celebration.sourceLabel}
              </p>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={dismissRewardCelebration}
        aria-label="Dismiss milestone notification"
        className="rounded-lg p-1 text-slate-400 transition hover:bg-white/70 hover:text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
