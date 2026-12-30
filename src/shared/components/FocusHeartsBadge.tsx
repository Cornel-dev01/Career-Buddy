import React, { useEffect, useState } from 'react';
import { Heart, HeartHandshake, Sparkles } from 'lucide-react';
import { computeRecoveredHearts } from '../game/progressionEngine';
import { getHeartRegenMs } from '../game/aeroOwlPalette';
import { useMockStore } from '../store/mockStore';

interface FocusHeartsBadgeProps {
  variant?: 'compact' | 'bar';
  surface?: 'auto' | 'dark-hud';
  className?: string;
}

/**
 * Displays the learner's 5 regenerating Focus Hearts (1 hour per heart).
 * Calm, positive, earned through learning, and theme-synced across all 8 themes.
 */
export const FocusHeartsBadge: React.FC<FocusHeartsBadgeProps> = ({
  variant = 'compact',
  surface = 'auto',
  className = '',
}) => {
  const rewards = useMockStore((s) => s.rewards);
  const role = useMockStore((s) => s.role);
  const species = useMockStore((s) => s.ecr.learner.owlAppearance?.species);
  const syncHeartRegen = useMockStore((s) => s.syncHeartRegen);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const regenMs = getHeartRegenMs(species);

  const recovered = computeRecoveredHearts(rewards, nowMs, regenMs);
  const isFull = recovered.hearts >= recovered.maxHearts;

  useEffect(() => {
    setNowMs(Date.now());
  }, [rewards.hearts, rewards.heartRegenStartedAt, species]);

  useEffect(() => {
    if (role === 'doctor') return;
    if (recovered.recoveredCount > 0) {
      syncHeartRegen(nowMs);
    }
  }, [recovered.recoveredCount, nowMs, role, syncHeartRegen]);

  useEffect(() => {
    if (role === 'doctor' || isFull) return;
    const id = window.setInterval(() => {
      const tick = Date.now();
      setNowMs(tick);
      const st = useMockStore.getState();
      const check = computeRecoveredHearts(
        st.rewards,
        tick,
        getHeartRegenMs(st.ecr.learner.owlAppearance?.species)
      );
      if (check.recoveredCount > 0) {
        syncHeartRegen(tick);
      }
    }, 30_000);
    return () => window.clearInterval(id);
  }, [isFull, role, syncHeartRegen]);

  if (role === 'doctor') return null;

  const heartsArr = Array.from({ length: recovered.maxHearts }, (_, i) => i);
  const isDarkHud = surface === 'dark-hud';

  const statusText = isFull
    ? 'Full Focus'
    : recovered.hearts === 0
      ? `Resting · Next ♥ ${recovered.nextHeartLabel ?? recovered.regenIntervalLabel}`
      : `Next ♥ ${recovered.nextHeartLabel ?? recovered.regenIntervalLabel}`;

  if (variant === 'compact') {
    return (
      <div
        title={
          isFull
            ? `All 5 Focus Hearts full! Recharges 1 heart every ${recovered.regenIntervalLabel}.`
            : `${recovered.hearts}/${recovered.maxHearts} Focus Hearts · Regenerates 1 heart every ${recovered.regenIntervalLabel}.`
        }
        aria-label={`${recovered.hearts} of ${recovered.maxHearts} Focus Hearts. ${statusText}`}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
          isDarkHud
            ? 'border-white/20 bg-slate-950/75 text-white shadow-md backdrop-blur-md'
            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)]'
        } ${className}`}
      >
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {heartsArr.map((idx) => {
            const filled = idx < recovered.hearts;
            return (
              <Heart
                key={idx}
                className={`h-3.5 w-3.5 transition-all duration-300 ${
                  filled
                    ? 'fill-rose-500 text-rose-500'
                    : isDarkHud
                      ? 'text-slate-400/75'
                      : 'text-[var(--cb-text-muted)] opacity-50'
                }`}
              />
            );
          })}
        </span>
        <span
          className={`font-game text-[11px] tabular-nums ${
            isDarkHud ? 'text-rose-200' : 'text-[var(--cb-text)]'
          }`}
        >
          {recovered.hearts}/{recovered.maxHearts}
        </span>
        {!isFull && (
          <span
            className={`text-[10px] font-semibold ${
              recovered.hearts === 0
                ? isDarkHud
                  ? 'animate-pulse text-amber-300'
                  : 'animate-pulse text-amber-700 dark:text-amber-300'
                : isDarkHud
                  ? 'text-cyan-200/90'
                  : 'text-[var(--cb-text-muted)]'
            }`}
          >
            · Next ♥ {recovered.nextHeartLabel ?? recovered.regenIntervalLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      aria-label={`${recovered.hearts} of ${recovered.maxHearts} Focus Hearts. ${statusText}`}
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-xs text-[var(--cb-text)] dark:border-slate-700/80 dark:bg-slate-800/65 ${className}`}
    >
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {heartsArr.map((idx) => {
            const filled = idx < recovered.hearts;
            return (
              <Heart
                key={idx}
                className={`h-4 w-4 transition-all duration-300 ${
                  filled
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-[var(--cb-text-muted)] opacity-55'
                }`}
              />
            );
          })}
        </span>
        <span className="font-game text-xs font-bold text-[var(--cb-text)]">
          {recovered.hearts}/{recovered.maxHearts} Focus Hearts
        </span>
      </div>

      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
          isFull
            ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
            : recovered.hearts === 0
              ? 'border border-amber-400/40 bg-amber-500/15 text-amber-800 dark:text-amber-200'
              : 'bg-[var(--cb-surface)] text-[var(--cb-text)] ring-1 ring-[var(--cb-border)] dark:bg-slate-700/70 dark:text-slate-200'
        }`}
      >
        {isFull ? (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            <span>Full Focus · {recovered.regenIntervalLabel} / ♥</span>
          </>
        ) : (
          <span>
            Next ♥ {recovered.nextHeartLabel ?? recovered.regenIntervalLabel} · {recovered.regenIntervalLabel} / heart
          </span>
        )}
      </span>
    </div>
  );
};

interface FocusBreakRechargeCardProps {
  nextHeartLabel: string | null;
  onGoToCheckIn: () => void;
  contextHint?: string;
}

/**
 * Calm, stress-free Break & Recharge card shown when a learner hits 0 Focus Hearts.
 * Reading Briefings, Study Guides, 3D flying & Roadmaps always stay accessible!
 */
export const FocusBreakRechargeCard: React.FC<FocusBreakRechargeCardProps> = ({
  nextHeartLabel,
  onGoToCheckIn,
  contextHint,
}) => (
  <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4 text-[var(--cb-text)]">
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-lg ring-1 ring-amber-400/40">
        🦉
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="font-display text-sm font-bold text-[var(--cb-text)]">
            Your Owl is resting! Take a short break.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)]">
            {contextHint ??
              'Graded quiz and practice retries pause calmly until a Focus Heart returns. You can still read Briefings, Study Guides, explore your 3D world, and view your Roadmap anytime!'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--cb-text)]">
            <Heart className="h-3 w-3 text-rose-500" />
            Next Focus Heart in {nextHeartLabel ?? '1h'}
          </span>

          <button
            type="button"
            onClick={onGoToCheckIn}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
          >
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>Check In for +1 Free Heart</span>
          </button>
        </div>
      </div>
    </div>
  </div>
);
