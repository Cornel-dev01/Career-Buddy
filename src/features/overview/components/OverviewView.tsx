import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  Compass,
  HeartPulse,
  Lock,
  Palette,
  Sparkles,
  Swords,
  Target,
  Award,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { computeStageUnlocks } from '../../../shared/game/progressionEngine';
import { ECRStageId } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { ActiveQuestBoard, RpgStatsAndShop } from './GameHubWidgets';
import { DoctorDashboardView } from '../../mentor/components/DoctorDashboardView';

const CareerWorldMap3D = React.lazy(() =>
  import('../../../shared/components/three/CareerWorldMap3D').then((m) => ({
    default: m.CareerWorldMap3D,
  }))
);

type LearnerHubTab = 'quests' | 'shop' | 'stages';

export const OverviewView: React.FC = () => {
  const role = useMockStore((s) => s.role);
  if (role === 'doctor') {
    return <DoctorDashboardView />;
  }
  return <LearnerOverviewView />;
};

const LearnerOverviewView: React.FC = () => {
  const { ecr, rewards, role, setActiveSection } = useMockStore(
    useShallow((s) => ({
      ecr: s.ecr,
      rewards: s.rewards,
      role: s.role,
      setActiveSection: s.setActiveSection,
    }))
  );
  const metrics = useMemo(() => computeEcrMetrics(ecr), [ecr]);
  const unlocks = useMemo(
    () => computeStageUnlocks(ecr, rewards, role),
    [ecr, rewards, role]
  );
  const isDoctor = false;
  const [hubTab, setHubTab] = useState<LearnerHubTab>('quests');
  const [mapStageSelection, setMapStageSelection] = useState<{
    id: ECRStageId;
    sequence: number;
  } | null>(null);
  const stagesSectionRef = useRef<HTMLDivElement | null>(null);
  const stageCardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleMapStageSelection = (id: ECRStageId) => {
    setMapStageSelection((current) => ({
      id,
      sequence: (current?.sequence ?? 0) + 1,
    }));
    if (!isDoctor) {
      setHubTab('stages');
    }
  };

  useEffect(() => {
    if (!mapStageSelection) return;
    const rafId = requestAnimationFrame(() => {
      const targetCard = stageCardRefs.current[mapStageSelection.id];
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        stagesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [mapStageSelection, hubTab]);

  const stageCards: {
    id: ECRStageId;
    step: string;
    title: string;
    status: 'completed' | 'in_progress' | 'not_started';
    highlight: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'discovery',
      step: 'Stage 1',
      title: isDoctor ? 'Discovery & Emotional Map' : 'About Me',
      status: ecr.discovery.status,
      highlight: `Confidence ${ecr.discovery.emotionalMapping.confidenceLevel}/10`,
      detail: 'Share your favorite subjects, hobbies, and how you feel.',
      icon: HeartPulse,
    },
    {
      id: 'diagnosis',
      step: 'Stage 2',
      title: isDoctor ? 'Clinical Diagnosis Reports' : 'Career Explorer',
      status: ecr.diagnosis.status,
      highlight: `${metrics.completedMicroTasks}/${metrics.totalMicroTasks} tasks done`,
      detail: 'Try fun mini-tasks to test out career ideas.',
      icon: Compass,
    },
    {
      id: 'curriculum',
      step: 'Stage 3',
      title: isDoctor ? '12-Month Living Curriculum' : 'My Learning Plan',
      status: ecr.curriculum.status,
      highlight: `${metrics.curriculumPercent}% complete`,
      detail: 'Step-by-step lessons and goals for your future.',
      icon: BookOpenCheck,
    },
    {
      id: 'checkins',
      step: 'Stage 4',
      title: isDoctor ? 'Monthly Clinical Check-ins' : 'Mentor Check-In',
      status: ecr.checkins.status,
      highlight: ecr.checkins.nextScheduledSession.date
        ? `Next: ${ecr.checkins.nextScheduledSession.date}`
        : unlocks.stages.checkins.badgeText,
      detail: 'Check in with your AI Career Doctor and share your mood.',
      icon: CalendarClock,
    },
    {
      id: 'graduation',
      step: 'Stage 5',
      title: isDoctor ? 'Graduation & Career Toolkit' : 'Trophy Case',
      status: ecr.graduation.status,
      highlight: `${metrics.unlockedBadges}/${metrics.totalBadges} badges`,
      detail: 'See your 3D trophies, projects, and CV.',
      icon: Award,
    },
  ];

  const nextActiveStage =
    stageCards.find((s) => s.id === unlocks.nextActiveStage) ?? stageCards[0];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Clean Hero Banner with 1 Clear Primary Action */}
      <section className="hud-panel p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5 sm:space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-game text-[11px] font-bold uppercase tracking-wider sm:px-3 sm:py-1 sm:text-xs ${
                isDoctor
                  ? 'bg-indigo-500/15 text-indigo-400'
                  : 'bg-teal-500/15 text-teal-400'
              }`}
            >
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {isDoctor ? 'Mentor Overview' : `Welcome back, ${ecr.learner.preferredName}!`}
            </span>

            <h1 className="font-display text-xl font-bold leading-tight tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
              {isDoctor
                ? `${ecr.learner.name}'s Career Record`
                : 'Your Career Quest World'}
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {isDoctor
                ? ecr.diagnosis.diagnosticSummary
                : rewards.reducedMotion3D
                ? 'Tap any hub on your quest map below to jump into a quest, or continue your current step.'
                : 'Tap any hub on your 3D globe below to jump into a quest, or continue your current step.'}
            </p>
          </div>

          {!isDoctor ? (
            <button
              type="button"
              onClick={() => setActiveSection(nextActiveStage.id)}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-4 py-2.5 font-game text-xs font-bold uppercase tracking-wider text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110 sm:w-auto sm:rounded-2xl sm:px-5 sm:py-3.5 sm:text-sm"
            >
              <span className="truncate">Continue: {nextActiveStage.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 px-4 py-3 text-xs">
              <span className="font-semibold text-indigo-800">
                Plan: {metrics.curriculumPercent}%
              </span>
              <span className="text-slate-400">·</span>
              <span className="font-semibold text-emerald-700">
                Confidence: {ecr.discovery.emotionalMapping.confidenceLevel}/10
              </span>
            </div>
          )}
        </div>
      </section>

      {/* 3D Interactive Career World Map */}
      <Suspense
        fallback={
          <div className="flex h-[310px] items-center justify-center rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] font-game text-xs text-teal-600 sm:h-[430px] dark:text-cyan-400">
            Loading 3D Career World Map...
          </div>
        }
      >
        <CareerWorldMap3D
          stages={stageCards.map((c) => ({
            id: c.id,
            step: c.step,
            label: c.title,
            status: c.status,
            highlight: unlocks.stages[c.id].unlocked
              ? c.highlight
              : `Locked · ${unlocks.stages[c.id].badgeText}`,
            locked: !unlocks.stages[c.id].unlocked,
            unlockHint: unlocks.stages[c.id].reason,
          }))}
          onSelectStage={(id) => setActiveSection(id)}
          onHighlightStage={handleMapStageSelection}
          reducedMotion={rewards.reducedMotion3D}
        />
      </Suspense>

      {/* Progressive Disclosure Tabs for Learners (Less Is More) */}
      {!isDoctor ? (
        <div className="space-y-3 sm:space-y-4">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2">
            <button
              type="button"
              onClick={() => setHubTab('quests')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-game text-[11px] font-bold uppercase tracking-wider transition sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs ${
                hubTab === 'quests'
                  ? 'bg-teal-500 text-slate-950 shadow'
                  : 'hud-panel text-slate-500 hover:text-teal-400'
              }`}
            >
              <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Active Quests
            </button>
            <button
              type="button"
              onClick={() => setHubTab('shop')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-game text-[11px] font-bold uppercase tracking-wider transition sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs ${
                hubTab === 'shop'
                  ? 'bg-teal-500 text-slate-950 shadow'
                  : 'hud-panel text-slate-500 hover:text-teal-400'
              }`}
            >
              <Palette className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Stats &amp; Buddy Shop
            </button>
            <button
              type="button"
              onClick={() => setHubTab('stages')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 font-game text-[11px] font-bold uppercase tracking-wider transition sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs ${
                hubTab === 'stages'
                  ? 'bg-teal-500 text-slate-950 shadow'
                  : 'hud-panel text-slate-500 hover:text-teal-400'
              }`}
            >
              <Swords className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              All 5 Stages
            </button>
          </div>

          {hubTab === 'quests' && <ActiveQuestBoard />}
          {hubTab === 'shop' && <RpgStatsAndShop />}
          {hubTab === 'stages' && (
            <div ref={stagesSectionRef} className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
              {stageCards.map((card) => {
                const Icon = card.icon;
                const isMapSelected = mapStageSelection?.id === card.id;
                const gate = unlocks.stages[card.id];
                const isLocked = !gate.unlocked;
                return (
                  <button
                    key={
                      isMapSelected
                        ? `${card.id}-${mapStageSelection?.sequence ?? 0}`
                        : card.id
                    }
                    ref={(el) => {
                      stageCardRefs.current[card.id] = el;
                    }}
                    type="button"
                    onClick={() => setActiveSection(card.id)}
                    className={`hud-panel group flex flex-col justify-between p-3.5 text-left transition hover:-translate-y-0.5 sm:p-5 ${
                      isLocked
                        ? 'opacity-75 hover:border-slate-300'
                        : 'hover:border-teal-400'
                    } ${isMapSelected ? 'map-stage-highlight' : ''}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-game text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                          {isLocked ? (
                            <Lock className="h-4 w-4 text-slate-400" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                          {card.step}
                        </span>
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-game text-[10px] font-bold uppercase tracking-wider text-slate-600">
                            <Lock className="h-3 w-3" /> {gate.badgeText}
                          </span>
                        ) : (
                          <StatusBadge status={card.status} />
                        )}
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {isLocked ? gate.reason : card.detail}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
                      <span>{isLocked ? 'View unlock requirement' : card.highlight}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Doctor / Mentor View: 5-Stage Grid + Private Clinical Note */
        <div className="space-y-6">
          <div ref={stagesSectionRef} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {stageCards.map((card) => {
              const Icon = card.icon;
              const isMapSelected = mapStageSelection?.id === card.id;
              return (
                <button
                  key={
                    isMapSelected
                      ? `${card.id}-${mapStageSelection?.sequence ?? 0}`
                      : card.id
                  }
                  ref={(el) => {
                    stageCardRefs.current[card.id] = el;
                  }}
                  type="button"
                  onClick={() => setActiveSection(card.id)}
                  className={`hud-panel group flex flex-col justify-between p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-400 ${
                    isMapSelected ? 'map-stage-highlight' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-500">
                        <Icon className="h-4 w-4" />
                        {card.step}
                      </span>
                      <StatusBadge status={card.status} />
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      {card.highlight}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-end gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    <span>Open stage</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {ecr.checkins.consultations[0] && (
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-indigo-700" />
                  <h3 className="font-display text-base font-bold text-indigo-950">
                    Latest Clinical Note (Doctor Only)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('checkins')}
                  className="text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Open Check-ins
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                <strong className="text-slate-800">Observation:</strong>{' '}
                {ecr.checkins.consultations[0].clinicalNotes.observation}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
