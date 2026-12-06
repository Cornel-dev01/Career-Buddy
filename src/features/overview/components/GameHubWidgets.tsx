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

export const ActiveQuestBoard: React.FC = () => {
  const { rewards, claimQuestReward, setActiveSection } = useMockStore();
  const quests = rewards.quests ?? createInitialQuests();

  return (
    <section className="hud-panel p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400 ring-1 ring-teal-400/30">
            <Target className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-game text-base font-bold uppercase tracking-wide text-slate-900">
              Active Quest Board
            </h2>
            <p className="text-xs text-slate-500">
              Complete learning actions to unlock bonus XP and Career Coins
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-400/40 bg-yellow-500/10 px-3 py-1 font-game text-xs font-bold text-yellow-500">
          <Coins className="h-3.5 w-3.5" />
          {rewards.careerCoins ?? 25} Coins
        </span>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {quests.map((quest) => {
          const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100));
          const readyToClaim = quest.progress >= quest.target && !quest.claimed;

          return (
            <div
              key={quest.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                readyToClaim
                  ? 'quest-pulse border-amber-400/60 bg-amber-500/10'
                  : quest.claimed
                  ? 'border-emerald-500/30 bg-emerald-500/5 opacity-80'
                  : 'border-slate-200/80 bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-teal-500/15 px-2 py-0.5 font-game text-[10px] font-bold uppercase text-teal-400">
                    {quest.category}
                  </span>
                  <span className="font-game text-[11px] font-bold text-amber-400">
                    +{quest.rewardXp} XP · +{quest.rewardCoins}c
                  </span>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900">
                  {quest.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {quest.description}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between font-game text-[11px] font-semibold text-slate-500">
                  <span>Progress</span>
                  <span>
                    {quest.progress}/{quest.target}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {quest.claimed ? (
                  <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 py-1.5 font-game text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Claimed
                  </div>
                ) : readyToClaim ? (
                  <button
                    type="button"
                    onClick={() => claimQuestReward(quest.id)}
                    className="w-full rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 py-1.5 font-game text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
                  >
                    Claim Reward!
                  </button>
                ) : (
                  quest.targetSection && (
                    <button
                      type="button"
                      onClick={() => setActiveSection(quest.targetSection!)}
                      className="w-full rounded-lg border border-slate-200 py-1.5 font-game text-xs font-semibold text-slate-700 transition hover:border-teal-400 hover:text-teal-500"
                    >
                      Go to Stage →
                    </button>
                  )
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
  const { ecr, rewards, purchaseCosmetic, equipCosmetic } = useMockStore();
  const metrics = computeEcrMetrics(ecr);
  const { emotionalMapping } = ecr.discovery;

  const stats = [
    {
      label: 'Confidence (ATK)',
      value: emotionalMapping.confidenceLevel * 10,
      icon: Swords,
      color: 'from-emerald-500 to-teal-400',
    },
    {
      label: 'Calmness (DEF)',
      value: Math.max(10, (11 - emotionalMapping.anxietyLevel) * 10),
      icon: Shield,
      color: 'from-cyan-500 to-blue-500',
    },
    {
      label: 'Clarity (INT)',
      value: emotionalMapping.clarityLevel * 10,
      icon: Sparkles,
      color: 'from-violet-500 to-indigo-500',
    },
    {
      label: 'Mastery (DEX)',
      value: Math.max(15, metrics.curriculumPercent),
      icon: Zap,
      color: 'from-amber-500 to-orange-500',
    },
  ];

  const unlocked = rewards.unlockedCosmetics ?? ['default'];
  const equipped = rewards.equippedCosmetic ?? 'default';
  const coins = rewards.careerCoins ?? 25;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* RPG Character Attributes */}
      <section className="hud-panel p-5 shadow-xs">
        <h3 className="font-game text-base font-bold uppercase tracking-wide text-slate-900">
          Player Attributes (Derived from ECR)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Your real-world emotional &amp; learning growth powers up your character stats.
        </p>

        <div className="mt-4 space-y-3.5">
          {stats.map((st) => {
            const Icon = st.icon;
            return (
              <div key={st.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-2 text-slate-700">
                    <Icon className="h-3.5 w-3.5 text-teal-500" />
                    {st.label}
                  </span>
                  <span className="font-game font-bold text-teal-500">{st.value}/100</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${st.color} transition-all duration-500`}
                    style={{ width: `${Math.min(100, st.value)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Companion 3D Loadout Shop */}
      <section className="hud-panel p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-game text-base font-bold uppercase tracking-wide text-slate-900">
              <Palette className="h-4 w-4 text-cyan-400" />
              3D Companion Gear Shop
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Unlock &amp; equip 3D accessories on Dr. Hoot in your sidebar.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/15 px-2.5 py-1 font-game text-xs font-bold text-yellow-500">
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
                    : 'border-slate-200/80 bg-slate-50/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-slate-900">
                      {item.name}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.accent }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{item.description}</p>
                </div>

                <div className="mt-3">
                  {isEquipped ? (
                    <span className="block w-full rounded-lg bg-teal-500/20 py-1 text-center font-game text-[11px] font-bold text-teal-400">
                      Equipped
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => equipCosmetic(item.id)}
                      className="w-full rounded-lg border border-teal-400/50 py-1 font-game text-[11px] font-bold text-teal-400 transition hover:bg-teal-500/15"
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
                          : 'cursor-not-allowed bg-slate-200 text-slate-400'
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
