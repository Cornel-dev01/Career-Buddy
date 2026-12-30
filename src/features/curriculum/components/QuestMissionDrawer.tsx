import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Compass,
  FlaskConical,
  Link2,
  Navigation,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { LearningModule, QuestPhaseId } from '../../../shared/types/ecr';
import {
  MODULE_TYPE_POINTS,
  QUEST_PHASE_CHECKPOINT_COINS,
  useMockStore,
} from '../../../shared/store/mockStore';
import {
  MODULE_RICH_CONTENT,
  personalizeQuestText,
} from '../data/curriculumContent';
import { SKY_ISLAND_MAP } from '../data/skyAcademyMap';
import { soundEngine } from '../../../shared/utils/soundEngine';
import { computeRecoveredHearts } from '../../../shared/game/progressionEngine';
import { getHeartRegenMs } from '../../../shared/game/aeroOwlPalette';
import { FocusBreakRechargeCard } from '../../../shared/components/FocusHeartsBadge';

// Session-persisted mistake counters keyed by moduleId so closing/reopening the drawer
// cannot reset the 2-wrong-pick heart cost or fake 100% first-try Focused Flow.
let lastKnownResetCount = -1;
let lastKnownAccountKey = '';
const attemptMistakesByModule = new Map<string, number>();
const practiceMistakesByModule = new Map<string, Record<string, boolean>>();

interface QuestMissionDrawerProps {
  module: LearningModule;
  nextQuestModuleId: string | null;
  onClose: () => void;
  onFlyToNextQuest: (nextModuleId: string) => void;
}

const PHASES: {
  id: QuestPhaseId;
  num: number;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'learn', num: 1, label: 'Briefing', shortLabel: 'Briefing', icon: BookOpen },
  { id: 'plan', num: 2, label: 'Blueprint', shortLabel: 'Blueprint', icon: Compass },
  { id: 'practice', num: 3, label: 'Practice', shortLabel: 'Practice', icon: FlaskConical },
  { id: 'diy', num: 4, label: 'DIY Turn-In', shortLabel: 'DIY', icon: Wrench },
];

export const QuestMissionDrawer: React.FC<QuestMissionDrawerProps> = ({
  module,
  nextQuestModuleId,
  onClose,
  onFlyToNextQuest,
}) => {
  const {
    ecr,
    rewards,
    role,
    resetCount,
    authSession,
    completeQuestPhase,
    recordModuleFailure,
    setActiveSection,
    syncHeartRegen,
  } = useMockStore();
  const accountKey = `${authSession.email}:${authSession.isCustomRegistered}`;
  if (lastKnownResetCount !== resetCount || lastKnownAccountKey !== accountKey) {
    lastKnownResetCount = resetCount;
    lastKnownAccountKey = accountKey;
    attemptMistakesByModule.clear();
    practiceMistakesByModule.clear();
  }
  const soundEnabled = rewards.soundEnabled ?? true;
  const isDoctor = role === 'doctor';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const regenMs = getHeartRegenMs(ecr.learner.owlAppearance?.species);
  const recovered = computeRecoveredHearts(rewards, nowMs, regenMs);
  const heartsBlocked =
    !isDoctor && module.status !== 'completed' && recovered.hearts <= 0;

  useEffect(() => {
    if (isDoctor) return;
    syncHeartRegen();
    if (recovered.hearts >= recovered.maxHearts) return;
    const id = window.setInterval(() => {
      const tick = Date.now();
      setNowMs(tick);
      syncHeartRegen(tick);
    }, 30_000);
    return () => window.clearInterval(id);
  }, [isDoctor, recovered.hearts, recovered.maxHearts, syncHeartRegen]);

  const selectedCareerNames = useMemo(
    () => ecr.diagnosis.reports.filter((r) => r.isSelectedPath).map((r) => r.title),
    [ecr.diagnosis.reports]
  );

  const rich = MODULE_RICH_CONTENT[module.id];
  const mission = rich?.questMission;
  const islandNode = SKY_ISLAND_MAP[module.id];

  const completedPhases = useMemo<QuestPhaseId[]>(() => {
    if (module.status === 'completed') {
      return ['learn', 'plan', 'practice', 'diy'];
    }
    return module.completedPhases ?? [];
  }, [module.status, module.completedPhases]);

  const initialPhase: QuestPhaseId = useMemo(() => {
    if (module.status === 'completed') return 'learn';
    if (module.questPhase) return module.questPhase;
    if (!completedPhases.includes('learn')) return 'learn';
    if (!completedPhases.includes('plan')) return 'plan';
    if (!completedPhases.includes('practice')) return 'practice';
    return 'diy';
  }, [module.status, module.questPhase, completedPhases]);

  const [activePhase, setActivePhase] = useState<QuestPhaseId>(initialPhase);
  const [justFinishedMission, setJustFinishedMission] = useState(false);

  // Step 2 (Plan) state
  const [selectedPlanIdx, setSelectedPlanIdx] = useState<number | null>(
    module.planChoiceIndex ?? null
  );

  // Step 3 (Practice) state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practicePicked, setPracticePicked] = useState<Record<string, number>>({});
  const [practiceSolved, setPracticeSolved] = useState<Record<string, boolean>>(() => {
    if (completedPhases.includes('practice') && mission) {
      const done: Record<string, boolean> = {};
      mission.practice.forEach((p) => {
        done[p.id] = true;
      });
      return done;
    }
    return {};
  });
  const [practiceMistakes, setPracticeMistakes] = useState<Record<string, boolean>>(
    () => ({ ...(practiceMistakesByModule.get(module.id) ?? {}) })
  );
  const [attemptMistakes, setAttemptMistakes] = useState(
    () => attemptMistakesByModule.get(module.id) ?? 0
  );
  const [heartRestNotice, setHeartRestNotice] = useState<string | null>(null);
  const isBarnOwl = ecr.learner.owlAppearance?.species === 'barn_owl';
  const [insightDimmedPlanIdx, setInsightDimmedPlanIdx] = useState<number | null>(null);

  // Step 4 (DIY) state
  const [diyText, setDiyText] = useState(module.submittedReflection ?? '');
  const [diyLink, setDiyLink] = useState(module.submittedProjectUrl ?? '');
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [diyHint, setDiyHint] = useState<string | null>(null);

  // Reset local interactive state when switching to a different module
  useEffect(() => {
    setActivePhase(initialPhase);
    setJustFinishedMission(false);
    setSelectedPlanIdx(module.planChoiceIndex ?? null);
    setPracticeIdx(0);
    setPracticePicked({});
    setPracticeMistakes({ ...(practiceMistakesByModule.get(module.id) ?? {}) });
    setAttemptMistakes(attemptMistakesByModule.get(module.id) ?? 0);
    setHeartRestNotice(null);
    setInsightDimmedPlanIdx(null);
    if (
      (module.status === 'completed' ||
        (module.completedPhases ?? []).includes('practice')) &&
      mission
    ) {
      const done: Record<string, boolean> = {};
      mission.practice.forEach((p) => {
        done[p.id] = true;
      });
      setPracticeSolved(done);
    } else {
      setPracticeSolved({});
    }
    setDiyText(module.submittedReflection ?? '');
    setDiyLink(module.submittedProjectUrl ?? '');
    setCheckedItems({});
    setDiyHint(null);
  }, [module.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Allow Escape key to close drawer safely
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!mission) return null;

  const pText = (raw: string) => personalizeQuestText(raw, selectedCareerNames);
  const moduleXp = MODULE_TYPE_POINTS[module.type];

  const isPhaseUnlocked = (phaseId: QuestPhaseId): boolean => {
    if (module.status === 'completed') return true;
    if (phaseId === 'learn') return true;
    if (phaseId === 'plan') return completedPhases.includes('learn');
    if (phaseId === 'practice') return completedPhases.includes('plan');
    return completedPhases.includes('practice');
  };

  const canEarnCheckpoint = (phaseId: QuestPhaseId) =>
    module.status !== 'completed' &&
    !rewards.rewardedTaskIds.includes(`quest-phase:${module.id}:${phaseId}`);

  // Step 1 CTA
  const handleCompleteLearn = () => {
    completeQuestPhase(module.id, 'learn');
    setActivePhase('plan');
  };

  // Step 2 selection + CTA
  const selectedPlanOption =
    selectedPlanIdx !== null ? mission.blueprint.options[selectedPlanIdx] : null;
  const planSolved =
    Boolean(selectedPlanOption?.isBest) || completedPhases.includes('plan');

  const registerMistake = (reasonLabel: string) => {
    if (isDoctor || module.status === 'completed') {
      soundEngine.gentleHint(soundEnabled);
      return;
    }
    const nextMistakes = (attemptMistakesByModule.get(module.id) ?? attemptMistakes) + 1;
    if (nextMistakes >= 2) {
      attemptMistakesByModule.set(module.id, 0);
      setAttemptMistakes(0);
      setHeartRestNotice(
        "Oops! That cost 1 Focus Heart — Dr Who's-Who has a hint for your next try. Reviewing the Briefing stays free!"
      );
      recordModuleFailure(module.id, reasonLabel, Date.now());
      setNowMs(Date.now());
    } else {
      attemptMistakesByModule.set(module.id, nextMistakes);
      setAttemptMistakes(nextMistakes);
      setHeartRestNotice(null);
      soundEngine.gentleHint(soundEnabled);
    }
  };

  const handleGoToCheckIn = () => {
    onClose();
    setActiveSection('checkins');
  };

  const handleSelectBlueprint = (idx: number) => {
    if (heartsBlocked) return;
    setSelectedPlanIdx(idx);
    const opt = mission.blueprint.options[idx];
    if (opt?.isBest) {
      setHeartRestNotice(null);
      soundEngine.phaseClear(soundEnabled);
    } else {
      registerMistake(`2 tough tries on "${mission.islandName}" Blueprint`);
    }
  };

  const handleCompletePlan = () => {
    if (!planSolved || heartsBlocked) return;
    const bestIdx =
      selectedPlanOption?.isBest && selectedPlanIdx !== null
        ? selectedPlanIdx
        : mission.blueprint.options.findIndex((o) => o.isBest);
    completeQuestPhase(module.id, 'plan', {
      planChoiceIndex: bestIdx >= 0 ? bestIdx : 0,
    });
    setHeartRestNotice(null);
    setActivePhase('practice');
  };

  // Step 3 (Practice) handlers
  const currentPractice = mission.practice[practiceIdx] ?? mission.practice[0];
  const allPracticeSolved = mission.practice.every((step) => practiceSolved[step.id]);

  const handlePickPracticeOption = (stepId: string, optionIdx: number, correctIdx: number) => {
    if (heartsBlocked) return;
    if (practiceSolved[stepId]) return;
    setPracticePicked((prev) => ({ ...prev, [stepId]: optionIdx }));
    if (optionIdx === correctIdx) {
      setPracticeSolved((prev) => ({ ...prev, [stepId]: true }));
      setHeartRestNotice(null);
      soundEngine.phaseClear(soundEnabled);
    } else {
      setPracticeMistakes((prev) => {
        const next = { ...prev, [stepId]: true };
        practiceMistakesByModule.set(module.id, next);
        return next;
      });
      registerMistake(`2 wrong picks in "${mission.islandName}" Practice Lab`);
    }
  };

  const handleCompletePractice = () => {
    if (!allPracticeSolved || heartsBlocked) return;
    const total = Math.max(1, mission.practice.length);
    const recordedMistakes = practiceMistakesByModule.get(module.id) ?? practiceMistakes;
    const firstTryCorrect = mission.practice.filter((s) => !recordedMistakes[s.id]).length;
    const scorePct = Math.round((firstTryCorrect / total) * 100);
    practiceMistakesByModule.delete(module.id);
    attemptMistakesByModule.delete(module.id);
    completeQuestPhase(module.id, 'practice', { practiceScore: scorePct });
    setHeartRestNotice(null);
    setActivePhase('diy');
  };

  // Step 4 (DIY) submit
  const handleSubmitDiy = (e: React.FormEvent) => {
    e.preventDefault();
    if (heartsBlocked) return;
    const minChars = mission.diy.minChars ?? 12;
    const trimmed = diyText.trim();
    if (trimmed.length < minChars) {
      soundEngine.gentleHint(soundEnabled);
      setDiyHint(
        `Dr Who's-Who tip: share at least one short sentence (${minChars}+ characters) in your own words so we can record your real insight!`
      );
      return;
    }
    setDiyHint(null);
    completeQuestPhase(module.id, 'diy', {
      submittedReflection: trimmed,
      submittedProjectUrl: diyLink.trim() || undefined,
    });
    setJustFinishedMission(true);
  };

  const nextIslandNode = nextQuestModuleId ? SKY_ISLAND_MAP[nextQuestModuleId] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/55 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Quest Mission: ${mission.islandName}`}
        className="cb-glass-chrome flex h-full max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] shadow-2xl"
      >
        {/* Top Mission Header */}
        <header className="shrink-0 border-b border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-teal-700 dark:text-teal-300">
                  M{module.monthNumber} · {mission.islandName}
                </span>
                {module.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Beacon Lit · Replay Mode
                  </span>
                ) : (
                  <>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-800 dark:text-amber-300">
                      +{moduleXp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2.5 py-0.5 text-[var(--cb-text-muted)]">
                      <Coins className="h-3 w-3 text-amber-500" />+{QUEST_PHASE_CHECKPOINT_COINS} / step
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-[var(--cb-text)]">
                {mission.missionCodename}: {module.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Quest Mission"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] transition hover:bg-[var(--cb-surface-muted)] hover:text-[var(--cb-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 4-Step AWS Cloud Quest Progress Stepper */}
          {!justFinishedMission && (
            <nav
              aria-label="Mission steps"
              className="mt-3.5 grid grid-cols-4 gap-1 sm:gap-1.5"
            >
              {PHASES.map((p) => {
                const Icon = p.icon;
                const done = completedPhases.includes(p.id);
                const unlocked = isPhaseUnlocked(p.id);
                const current = activePhase === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!unlocked}
                    aria-label={`Step ${p.num}: ${p.label}`}
                    aria-current={current ? 'step' : undefined}
                    onClick={() => unlocked && setActivePhase(p.id)}
                    className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1.5 font-bold transition disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-0 sm:flex-row sm:gap-1.5 sm:px-2 sm:py-2 sm:text-xs ${
                      current
                        ? 'border-teal-500 bg-teal-600 text-white shadow-xs'
                        : done
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text-muted)] hover:border-teal-400'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] leading-none sm:text-xs">
                      {done && !current ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="sm:hidden">{p.num}</span>
                    </span>
                    <span className="whitespace-nowrap text-[10px] leading-tight tracking-tight sm:hidden">
                      {p.shortLabel}
                    </span>
                    <span className="hidden truncate sm:inline">
                      {p.num} · {p.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* Scrollable Mission Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4 sm:px-5 sm:py-5">
          {justFinishedMission ? (
            /* CELEBRATION SCREEN */
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/15 text-4xl shadow-inner ring-2 ring-emerald-400/40">
                🦉✨
              </div>
              <span className="mt-4 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Beacon Lit on {islandNode?.islandName ?? mission.islandName}!
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold text-[var(--cb-text)]">
                Mission Accomplished!
              </h3>
              <p className="mt-2 max-w-md text-sm text-[var(--cb-text-muted)]">
                {mission.citizen.name} is cheering for you! Your reflection is saved to your
                Electronic Career Record, your island beacon is glowing emerald, and you earned{' '}
                <strong className="text-teal-700 dark:text-teal-300">+{moduleXp} XP</strong>.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {nextQuestModuleId && nextIslandNode ? (
                  <button
                    type="button"
                    onClick={() => onFlyToNextQuest(nextQuestModuleId)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-teal-700"
                  >
                    <Navigation className="h-4 w-4" />
                    <span>
                      Fly to Next Island (M{nextIslandNode.monthNumber} · {nextIslandNode.islandName})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Celebrate in Sky Academy</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-4 py-3 text-sm font-semibold text-[var(--cb-text)] hover:bg-[var(--cb-surface-muted)]"
                >
                  Back to Sky Map
                </button>
              </div>
            </div>
          ) : activePhase === 'learn' ? (
            /* STEP 1: CITIZEN BRIEFING (LEARN) */
            <div className="space-y-4">
              {/* Citizen Challenge Card */}
              <div className="rounded-2xl border border-teal-500/25 bg-teal-500/10 p-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--cb-surface)] text-2xl shadow-xs ring-1 ring-[var(--cb-border)]">
                    {mission.citizen.avatarEmoji}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
                      {mission.citizen.name} · {mission.citizen.role}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[var(--cb-text-muted)]">
                      “{mission.citizen.greeting}”
                    </p>
                    <p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--cb-text)]">
                      {pText(mission.citizen.problemStatement)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bite-Sized Briefing Cards */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                  Field Notes · Quick Briefing
                </p>
                {mission.briefingCards.map((card, idx) => (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <h3 className="font-display text-sm font-bold text-[var(--cb-text)]">
                        {card.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                      {pText(card.summary)}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-500/10 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:text-teal-300">
                      <Sparkles className="h-3 w-3" />
                      {card.takeaway}
                    </p>
                  </div>
                ))}
              </div>

              {/* Optional Video Chapters preview for video modules */}
              {rich.videoChapters && rich.videoChapters.length > 0 && (
                <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                    Studio Lesson Highlights
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-[var(--cb-text-muted)]">
                    {rich.videoChapters.map((ch) => (
                      <li key={ch} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                        <span>{ch}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {heartsBlocked && (
                <FocusBreakRechargeCard
                  nextHeartLabel={recovered.nextHeartLabel}
                  onGoToCheckIn={handleGoToCheckIn}
                  contextHint="You can read this Briefing and review every field note anytime! Graded Blueprint and Practice checks pause calmly until a Focus Heart returns."
                />
              )}
            </div>
          ) : activePhase === 'plan' ? (
            /* STEP 2: STRATEGY BLUEPRINT (PLAN) */
            <div className="space-y-4">
              {heartsBlocked && (
                <FocusBreakRechargeCard
                  nextHeartLabel={recovered.nextHeartLabel}
                  onGoToCheckIn={handleGoToCheckIn}
                />
              )}

              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Step 2 · Strategy Blueprint
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-[var(--cb-text)]">
                    {pText(mission.blueprint.prompt)}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
                    Pick the smartest blueprint below. Taking 2 wrong picks across checks rests 1 Focus Heart — read calmly and follow Dr Who&apos;s-Who&apos;s hints!
                  </p>
                </div>
                {isBarnOwl && !planSolved && (
                  <button
                    type="button"
                    disabled={insightDimmedPlanIdx !== null || heartsBlocked}
                    onClick={() => {
                      const wrongIdx = mission.blueprint.options.findIndex((o) => !o.isBest);
                      if (wrongIdx >= 0) setInsightDimmedPlanIdx(wrongIdx);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-violet-400/50 bg-violet-500/15 px-3 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-55 dark:text-violet-200"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {insightDimmedPlanIdx !== null
                        ? 'Insight Used'
                        : 'Owl Insight (Free)'}
                    </span>
                  </button>
                )}
              </div>

              {heartRestNotice && !heartsBlocked && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  {heartRestNotice}
                </div>
              )}

              <div className="space-y-2.5">
                {mission.blueprint.options.map((opt, idx) => {
                  const isPicked = selectedPlanIdx === idx;
                  const showBest = isPicked && opt.isBest;
                  const showRetry = isPicked && !opt.isBest;
                  const isInsightDimmed = insightDimmedPlanIdx === idx && !showBest;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={heartsBlocked}
                      onClick={() => handleSelectBlueprint(idx)}
                      className={`w-full rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-55 ${
                        showBest
                          ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/25'
                          : showRetry
                          ? 'border-amber-400 bg-amber-500/10'
                          : isInsightDimmed
                          ? 'border-dashed border-[var(--cb-border)] bg-[var(--cb-surface-alt)] opacity-50'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[var(--cb-text)]">
                          {opt.title}
                        </p>
                        <span className="shrink-0 rounded-full bg-[var(--cb-surface)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--cb-text-muted)] ring-1 ring-[var(--cb-border)]">
                          {opt.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
                        {opt.summary}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Warm Dr Who's-Who Coaching Feedback */}
              {selectedPlanOption && (
                <div
                  className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                    selectedPlanOption.isBest
                      ? 'border-emerald-400/60 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                      : 'border-amber-400/60 bg-amber-500/10 text-amber-950 dark:text-amber-200'
                  }`}
                >
                  <p className="font-bold">
                    {selectedPlanOption.isBest
                      ? "🦉 Dr Who's-Who · Blueprint Approved!"
                      : "🦉 Dr Who's-Who · Try Another Angle!"}
                  </p>
                  <p className="mt-1">{selectedPlanOption.hootFeedback}</p>
                </div>
              )}
            </div>
          ) : activePhase === 'practice' ? (
            /* STEP 3: GUIDED PRACTICE LAB (PRACTICE) */
            <div className="space-y-4">
              {heartsBlocked && (
                <FocusBreakRechargeCard
                  nextHeartLabel={recovered.nextHeartLabel}
                  onGoToCheckIn={handleGoToCheckIn}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    Step 3 · Guided Practice Lab
                  </span>
                  <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                    Solve each check below. 2 wrong picks rest 1 Focus Heart — 100% first-try grants Focused Flow (+10 INT)!
                  </p>
                </div>
                <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-700 dark:text-teal-300">
                  Check {practiceIdx + 1} of {mission.practice.length}
                </span>
              </div>

              {heartRestNotice && !heartsBlocked && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  {heartRestNotice}
                </div>
              )}

              {/* Question Switcher Pills */}
              <div className="flex flex-wrap gap-1.5">
                {mission.practice.map((step, i) => {
                  const solved = Boolean(practiceSolved[step.id]);
                  const active = i === practiceIdx;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setPracticeIdx(i)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'border-teal-500 bg-teal-600 text-white'
                          : solved
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)]'
                      }`}
                    >
                      {solved && <Check className="h-3.5 w-3.5" />}
                      <span>Challenge {i + 1}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Practice Question */}
              {currentPractice && (
                <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
                  <span className="rounded-full bg-[var(--cb-surface)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--cb-text-muted)] ring-1 ring-[var(--cb-border)]">
                    {currentPractice.kind === 'myth_buster'
                      ? 'Myth Buster'
                      : currentPractice.kind === 'order_check'
                      ? 'Order Check'
                      : 'Real Scenario'}
                  </span>
                  <h3 className="mt-2 font-display text-sm font-bold leading-snug text-[var(--cb-text)]">
                    {pText(currentPractice.prompt)}
                  </h3>

                  <div className="mt-3 space-y-2">
                    {currentPractice.options.map((opt, optIdx) => {
                      const picked = practicePicked[currentPractice.id] === optIdx;
                      const isCorrectOpt = optIdx === currentPractice.correctIndex;
                      const isSolvedHere = Boolean(practiceSolved[currentPractice.id]);

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={heartsBlocked}
                          onClick={() =>
                            handlePickPracticeOption(
                              currentPractice.id,
                              optIdx,
                              currentPractice.correctIndex
                            )
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${
                            isSolvedHere && isCorrectOpt
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200'
                              : picked && !isCorrectOpt
                              ? 'border-amber-400 bg-amber-500/10 text-amber-950 dark:text-amber-200'
                              : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] hover:border-teal-400'
                          }`}
                        >
                          <span>{opt}</span>
                          {isSolvedHere && isCorrectOpt && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dr Who's-Who Warm Coaching or Success */}
                  {practicePicked[currentPractice.id] !== undefined && (
                    <div
                      className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                        practiceSolved[currentPractice.id]
                          ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                          : 'border-amber-400/50 bg-amber-500/10 text-amber-950 dark:text-amber-200'
                      }`}
                    >
                      <strong>
                        {practiceSolved[currentPractice.id]
                          ? '🦉 Great thinking!'
                          : "🦉 Dr Who's-Who Hint:"}
                      </strong>{' '}
                      {practiceSolved[currentPractice.id]
                        ? currentPractice.hootSuccess
                        : currentPractice.hootHint}
                    </div>
                  )}

                  {/* Advance to next challenge automatically helper */}
                  {practiceSolved[currentPractice.id] &&
                    practiceIdx < mission.practice.length - 1 && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setPracticeIdx((idx) => idx + 1)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
                        >
                          <span>Next Challenge</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                </div>
              )}
            </div>
          ) : (
            /* STEP 4: DIY MISSION TURN-IN (DIY) */
            <form id="quest-diy-form" onSubmit={handleSubmitDiy} className="space-y-4">
              {heartsBlocked && (
                <FocusBreakRechargeCard
                  nextHeartLabel={recovered.nextHeartLabel}
                  onGoToCheckIn={handleGoToCheckIn}
                />
              )}
              <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Step 4 · DIY Mission Turn-In
                </span>
                <h3 className="mt-1 font-display text-base font-bold text-[var(--cb-text)]">
                  {mission.diy.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                  {pText(mission.diy.challengePrompt)}
                </p>
              </div>

              {/* Friendly Quick Self-Checklist */}
              <div className="space-y-2 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                  Mission Self-Check
                </p>
                {mission.diy.checklist.map((item, idx) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--cb-text)]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checkedItems[idx])}
                      onChange={(e) =>
                        setCheckedItems((prev) => ({
                          ...prev,
                          [idx]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded accent-teal-600"
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>

              {mission.diy.supportsProjectLink && (
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--cb-text)]">
                    <Link2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    Optional Project / Prototype Link (Figma, Tinkercad, Drive, GitHub)
                  </label>
                  <input
                    type="url"
                    value={diyLink}
                    onChange={(e) => setDiyLink(e.target.value)}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Your Mission Response (saved to your Career Record)
                </label>
                <textarea
                  rows={4}
                  value={diyText}
                  onChange={(e) => {
                    setDiyText(e.target.value);
                    if (diyHint) setDiyHint(null);
                  }}
                  placeholder={mission.diy.placeholder}
                  className="mt-1.5 w-full rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5 text-xs leading-relaxed text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
                {diyHint && (
                  <p className="mt-2 rounded-xl border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                    {diyHint}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Bottom Single Obvious Primary Action Bar */}
        {!justFinishedMission && (
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-5 sm:py-3.5">
            <span className="min-w-0 text-[11px] leading-snug text-[var(--cb-text-muted)]">
              {activePhase === 'learn'
                ? 'No timers · Read at your own pace'
                : activePhase === 'plan'
                ? planSolved
                  ? 'Blueprint ready!'
                  : 'Choose the best blueprint to continue'
                : activePhase === 'practice'
                ? allPracticeSolved
                  ? 'All lab checks cleared!'
                  : 'Clear every check to unlock DIY'
                : 'Authentic answer lights up your island beacon!'}
            </span>

            {activePhase === 'learn' && (
              <button
                type="button"
                disabled={heartsBlocked}
                onClick={handleCompleteLearn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>
                  {heartsBlocked ? 'Resting · Check In Above' : 'Plan Strategy'}
                  {!heartsBlocked &&
                    canEarnCheckpoint('learn') &&
                    ` (+${QUEST_PHASE_CHECKPOINT_COINS} Coins)`}
                </span>
                {!heartsBlocked && <ArrowRight className="h-4 w-4" />}
              </button>
            )}

            {activePhase === 'plan' && (
              <button
                type="button"
                disabled={!planSolved || heartsBlocked}
                onClick={handleCompletePlan}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>
                  Start Practice Lab
                  {canEarnCheckpoint('plan') &&
                    ` (+${QUEST_PHASE_CHECKPOINT_COINS} Coins)`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {activePhase === 'practice' && (
              <button
                type="button"
                disabled={!allPracticeSolved || heartsBlocked}
                onClick={handleCompletePractice}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>
                  Open DIY Turn-In
                  {canEarnCheckpoint('practice') &&
                    ` (+${QUEST_PHASE_CHECKPOINT_COINS} Coins)`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {activePhase === 'diy' && (
              <button
                type="submit"
                form="quest-diy-form"
                disabled={heartsBlocked}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {module.status === 'completed'
                    ? 'Save Updated Reflection'
                    : `Complete Mission (+${moduleXp} XP)`}
                </span>
              </button>
            )}
          </footer>
        )}
      </div>
    </div>
  );
};
