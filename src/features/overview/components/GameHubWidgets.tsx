import React from 'react';
import {
  CheckCircle2,
  Coins,
  Palette,
  Shield,
  Sparkles,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import {
  COMPANION_COSMETICS,
  computeEcrMetrics,
  createInitialQuests,
  useMockStore,
} from '../../../shared/store/mockStore';
import { computeEffectivePlayerStats } from '../../../shared/game/progressionEngine';
import { FocusHeartsBadge } from '../../../shared/components/FocusHeartsBadge';

export const ActiveQuestBoard: React.FC = () => {
  const { rewards, activeSection, claimQuestReward, setActiveSection } = useMockStore();
  const quests = rewards.quests ?? createInitialQuests();

  return (
    <section className="hud-panel p-3.5 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400 ring-1 ring-teal-400/30">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-game text-sm font-bold uppercase tracking-wide text-[var(--cb-text)] sm:text-base">
              Active Quest Board
            </h2>
            <p className="text-xs text-[var(--cb-text-muted)] sm:text-[13px] dark:text-slate-300">
              Complete learning actions to unlock bonus XP and Career Coins
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-400/40 bg-yellow-500/10 px-2.5 py-0.5 font-game text-[11px] font-bold text-amber-700 sm:px-3 sm:py-1 sm:text-xs dark:text-yellow-300">
          <Coins className="h-3.5 w-3.5" />
          {rewards.careerCoins ?? 25} Coins
        </span>
      </div>

      <div className="mt-3 grid gap-2.5 sm:mt-4 sm:gap-3 md:grid-cols-3">
        {quests.map((quest) => {
          const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100));
          const readyToClaim = quest.progress >= quest.target && !quest.claimed;

          return (
            <div
              key={quest.id}
              className={`flex flex-col justify-between rounded-xl border p-3 transition sm:p-4 ${
                readyToClaim
                  ? 'quest-pulse border-amber-400/60 bg-amber-500/12'
                  : quest.claimed
                  ? 'border-emerald-500/35 bg-emerald-500/10 opacity-90'
                  : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] dark:border-slate-700/80 dark:bg-slate-800/65'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-teal-500/15 px-2.5 py-0.5 font-game text-xs font-bold uppercase text-teal-700 dark:text-teal-200">
                    {quest.category}
                  </span>
                  <span className="font-game text-xs font-bold text-amber-700 dark:text-amber-300">
                    +{quest.rewardXp} XP · +{quest.rewardCoins}c
                  </span>
                </div>
                <h3 className="mt-2 font-display text-[15px] font-bold text-[var(--cb-text)]">
                  {quest.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--cb-text-muted)] dark:text-slate-200">
                  {quest.description}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between font-game text-xs font-semibold text-[var(--cb-text-muted)] dark:text-slate-300">
                  <span>Progress</span>
                  <span>
                    {quest.progress}/{quest.target}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {quest.claimed ? (
                  <div className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 py-1.5 font-game text-xs font-bold text-emerald-700 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4" />
                    Claimed
                  </div>
                ) : readyToClaim ? (
                  <button
                    type="button"
                    onClick={() => claimQuestReward(quest.id)}
                    className="min-h-[38px] w-full rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 py-1.5 font-game text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
                  >
                    Claim Reward!
                  </button>
                ) : (
                  quest.targetSection ? (
                    activeSection === quest.targetSection ? (
                      <span className="block w-full rounded-lg border border-dashed border-teal-400/50 bg-teal-500/10 py-2 text-center font-game text-xs font-semibold text-teal-700 dark:text-teal-200">
                        You&apos;re here!
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveSection(quest.targetSection!)}
                        className="min-h-[38px] w-full rounded-lg border border-[var(--cb-border)] py-1.5 font-game text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400 hover:text-teal-600 dark:border-slate-600 dark:hover:text-teal-300"
                      >
                        Go to Stage →
                      </button>
                    )
                  ) : null
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const RpgStatsAndShop: React.FC = () => {
  const { ecr, rewards, role, purchaseCosmetic, equipCosmetic } = useMockStore();
  const metrics = computeEcrMetrics(ecr);
  const effective = computeEffectivePlayerStats(
    ecr,
    rewards,
    metrics.curriculumPercent
  );

  const STAT_ICONS = {
    atk: Swords,
    def: Shield,
    int: Sparkles,
    dex: Zap,
  } as const;

  const unlocked = rewards.unlockedCosmetics ?? ['default'];
  const equipped = rewards.equippedCosmetic ?? 'default';
  const coins = rewards.careerCoins ?? 25;

  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
      {/* RPG Character Attributes */}
      <section className="hud-panel p-3.5 shadow-xs sm:p-5">
        <h3 className="font-game text-sm font-bold uppercase tracking-wide text-[var(--cb-text)] sm:text-base">
          Player Attributes (Live Stats)
        </h3>
        <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
          {effective.summaryCopy}
        </p>

        {/* Learner-only 5 Focus Hearts strip */}
        {role !== 'doctor' && (
          <div className="mt-3">
            <FocusHeartsBadge variant="bar" />
          </div>
        )}

        {/* Active Buff & Debuff Status Pills */}
        {effective.allEffects.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Active status effects">
            {effective.allEffects.map((fx) => (
              <span
                key={fx.id}
                title={fx.description}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  fx.tone === 'buff'
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-400/55 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                }`}
              >
                <span>{fx.label}</span>
                <span className="font-game text-[10px] opacity-90">{fx.statTag}</span>
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 space-y-3.5">
          {effective.stats.map((st) => {
            const Icon = STAT_ICONS[st.key];
            return (
              <div
                key={st.label}
                className="space-y-1"
                title={`Base ${st.baseValue} → Live ${st.effectiveValue}`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2 text-[var(--cb-text)]">
                    <Icon className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    {st.label}
                  </span>
                  <span className="flex items-center gap-1.5 font-game font-bold">
                    <span className="text-teal-700 dark:text-teal-300">
                      {st.effectiveValue}/100
                    </span>
                    {st.delta !== 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                          st.delta > 0
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {st.delta > 0 ? `+${st.delta}` : st.delta}
                      </span>
                    )}
                  </span>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--cb-surface-muted)]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${st.color} transition-all duration-500`}
                    style={{ width: `${Math.min(100, st.effectiveValue)}%` }}
                  />
                  {st.delta !== 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-[var(--cb-text)]/45"
                      style={{ left: `${Math.min(99, Math.max(1, st.baseValue))}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Companion 3D Loadout Shop */}
      <section className="hud-panel p-3.5 shadow-xs sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-game text-sm font-bold uppercase tracking-wide text-[var(--cb-text)] sm:text-base">
              <Palette className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
              3D Companion Gear Shop
            </h3>
            <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
              Unlock &amp; equip 3D accessories on your Aero-Owl companion.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/15 px-2.5 py-1 font-game text-xs font-bold text-amber-600 dark:text-yellow-400">
            <Coins className="h-3.5 w-3.5" />
            {coins}
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {COMPANION_COSMETICS.map((item) => {
            const isUnlocked = unlocked.includes(item.id);
            const isEquipped = equipped === item.id;
            const canAfford = coins >= item.cost;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border p-3 ${
                  isEquipped
                    ? 'border-teal-400 bg-teal-500/10'
                    : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[var(--cb-text)]">
                      {item.name}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--cb-text-muted)]">{item.description}</p>
                </div>

                <div className="mt-3">
                  {isEquipped ? (
                    <span className="block w-full rounded-lg bg-teal-500/20 py-1 text-center font-game text-[11px] font-bold text-teal-700 dark:text-teal-300">
                      Equipped
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => equipCosmetic(item.id)}
                      className="w-full rounded-lg border border-teal-400/50 py-1 font-game text-[11px] font-bold text-teal-700 transition hover:bg-teal-500/15 dark:text-teal-300"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => purchaseCosmetic(item.id)}
                      className={`w-full rounded-lg py-1 font-game text-[11px] font-bold transition ${
                        canAfford
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'cursor-not-allowed bg-[var(--cb-surface-muted)] text-[var(--cb-text-muted)] opacity-70'
                      }`}
                    >
                      Unlock · {item.cost} Coins
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
