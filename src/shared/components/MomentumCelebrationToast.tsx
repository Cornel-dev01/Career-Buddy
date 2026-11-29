import React, { useEffect } from 'react';
import { Award, Sparkles, Star, X } from 'lucide-react';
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

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto absolute right-4 top-full z-50 mt-4 flex w-[calc(100vw-2rem)] max-w-md items-start justify-between gap-4 rounded-2xl border p-4 shadow-lg transition ${
        badge
          ? 'border-amber-300 bg-gradient-to-r from-amber-50 via-emerald-50 to-teal-50 text-slate-900'
          : 'border-emerald-200 bg-[#ecfdf5] text-emerald-950'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            badge ? 'bg-amber-500 text-white' : 'bg-[#0f766e] text-white'
          }`}
        >
          {badge ? <Award className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        </div>

        <div>
          {badge ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-sm font-bold text-slate-900">
                  Growth Milestone Unlocked: {badge.title}!
                </p>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                  {Array.from({ length: badge.stars }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-amber-500 text-amber-600"
                    />
                  ))}
                  +{badge.stars} {badge.stars === 1 ? 'Star' : 'Stars'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-700">
                +{celebration.pointsAdded} pts from &ldquo;{celebration.sourceLabel}&rdquo;.
                {badge.id === 'explorer'
                  ? ' Rank 2 (Challenger · 100 pts) is now open!'
                  : ' You have mastered the Challenger milestone!'}
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-sm font-bold text-[#0f766e]">
                +{celebration.pointsAdded} Career Momentum Points Earned!
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Completed &ldquo;{celebration.sourceLabel}&rdquo; — keep building momentum!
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
