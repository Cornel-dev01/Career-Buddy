import React from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Compass,
  HeartPulse,
  Lock,
  Sparkles,
  Award,
} from 'lucide-react';
import { computeEcrMetrics, useMockStore } from '../../../shared/store/mockStore';
import { ECRStageId } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { MomentumStatusWidget } from '../../../shared/components/MomentumStatusWidget';

export const OverviewView: React.FC = () => {
  const { ecr, role, setActiveSection } = useMockStore();
  const metrics = computeEcrMetrics(ecr);
  const isDoctor = role === 'doctor';

  const selectedCareers = ecr.diagnosis.reports.filter((r) => r.isSelectedPath);
  const nextModules = ecr.curriculum.growthPlanModules
    .filter((m) => m.status !== 'completed')
    .slice(0, 2);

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
      step: 'Stage 01',
      title: 'Discovery & Emotional Map',
      status: ecr.discovery.status,
      highlight: `Confidence ${ecr.discovery.emotionalMapping.confidenceLevel}/10 · Anxiety ${ecr.discovery.emotionalMapping.anxietyLevel}/10`,
      detail: `${ecr.discovery.intake.favoriteSubjects.length} favorite subjects, ${ecr.discovery.intake.roleModels.length} role models & emotional baseline logged.`,
      icon: HeartPulse,
    },
    {
      id: 'diagnosis',
      step: 'Stage 02',
      title: 'Clinical Diagnosis Reports',
      status: ecr.diagnosis.status,
      highlight: `${ecr.diagnosis.reports.length} Career Possibility Reports`,
      detail: `${metrics.completedMicroTasks}/${metrics.totalMicroTasks} exploration micro-tasks completed across top matches.`,
      icon: Compass,
    },
    {
      id: 'curriculum',
      step: 'Stage 03',
      title: '12-Month Living Curriculum',
      status: ecr.curriculum.status,
      highlight: `${metrics.completedModules}/${metrics.totalModules} Modules (${metrics.curriculumPercent}%)`,
      detail: `${ecr.curriculum.subjectRecommendations.length} Grade 11–12 subject tracks aligned to selected paths.`,
      icon: BookOpenCheck,
    },
    {
      id: 'checkins',
      step: 'Stage 04',
      title: 'Monthly Clinical Check-ins',
      status: ecr.checkins.status,
      highlight: `${ecr.checkins.consultations.length} Consultations Recorded`,
      detail: isDoctor
        ? 'Includes private clinical risk flags, parent alignment & session strategy.'
        : `Next 30-min session on ${ecr.checkins.nextScheduledSession.date}.`,
      icon: CalendarClock,
    },
    {
      id: 'graduation',
      step: 'Stage 05',
      title: 'Graduation & Career Toolkit',
      status: ecr.graduation.status,
      highlight: `${metrics.unlockedBadges}/${metrics.totalBadges} Badges · ${ecr.graduation.portfolioItems.length} Projects`,
      detail: `${ecr.graduation.careerToolkit.bursaryMatches.length} bursary matches & live high school CV preview ready.`,
      icon: Award,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Summary Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isDoctor
                    ? 'bg-indigo-50 text-indigo-800'
                    : 'bg-teal-50 text-teal-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isDoctor ? 'Clinician Case Overview' : 'Welcome back, Alex'}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {ecr.learner.grade} · {ecr.learner.school}
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {isDoctor
                ? `${ecr.learner.name}'s Electronic Career Record`
                : 'Your Living Career Mentorship Hub'}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
              {isDoctor
                ? ecr.diagnosis.diagnosticSummary
                : 'Take one calm step at a time. Explore your Career Possibility Reports, keep building your 12-month Living Growth Plan, and track how your confidence evolves.'}
            </p>
          </div>

          {/* Quick Vital KPIs */}
          <div className="grid shrink-0 grid-cols-3 gap-3 sm:min-w-[340px]">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Plan Progress
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-teal-700">
                {metrics.curriculumPercent}%
              </p>
              <p className="text-[11px] text-slate-500">
                {metrics.completedModules}/{metrics.totalModules} modules
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Confidence
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
                {ecr.discovery.emotionalMapping.confidenceLevel}
                <span className="text-sm font-medium text-slate-400">/10</span>
              </p>
              <p className="text-[11px] text-emerald-700">+3 since Apr</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Readiness
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-indigo-700">
                {ecr.graduation.readinessScore}%
              </p>
              <p className="text-[11px] text-slate-500">
                {metrics.earnedXp} XP earned
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Career Momentum & Growth Milestones (Learner View) */}
      {!isDoctor && <MomentumStatusWidget variant="full" />}

      {/* 5-Stage ECR Stepper Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            5-Stage Electronic Career Record (ECR)
          </h2>
          <span className="text-xs text-slate-500">
            Click any stage to open its interactive workspace
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stageCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveSection(card.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                      <Icon className="h-4 w-4 text-teal-700" />
                      {card.step}
                    </span>
                    <StatusBadge status={card.status} />
                  </div>

                  <h3 className="mt-3 font-display text-base font-bold text-slate-900 group-hover:text-teal-800">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-indigo-700">
                    {card.highlight}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {card.detail}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-end gap-1 text-xs font-semibold text-teal-700">
                  <span>Open stage</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-column Bottom Split: Active Career Paths + Next Modules / Doctor Snapshot */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Selected Career Paths */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              Active Prescribed Career Paths
            </h3>
            <button
              type="button"
              onClick={() => setActiveSection('diagnosis')}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              Compare all 4 reports
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {selectedCareers.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No active paths selected yet. Visit the Diagnosis stage to select 1–2 paths.
              </p>
            ) : (
              selectedCareers.map((career) => {
                const doneCount = career.assignedExplorationMicroTasks.filter(
                  (t) => t.status === 'completed'
                ).length;
                return (
                  <div
                    key={career.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                          {career.cluster}
                        </span>
                        <h4 className="font-display text-sm font-bold text-slate-900">
                          {career.title}
                        </h4>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        {career.matchScore}% Fit
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">{career.tagline}</p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Micro-tasks: {doneCount}/
                        {career.assignedExplorationMicroTasks.length} complete
                      </span>
                      <span>{career.salaryBands.entry}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Card: Role-Aware Focus */}
        {isDoctor ? (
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

            {ecr.checkins.consultations[0] && (
              <div className="mt-4 space-y-3 rounded-xl border border-indigo-100 bg-white p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    {ecr.checkins.consultations[0].monthLabel} (
                    {ecr.checkins.consultations[0].date})
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold uppercase text-emerald-800">
                    Risk: {ecr.checkins.consultations[0].clinicalNotes.riskFlag}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-600">
                  <strong className="text-slate-800">Observation:</strong>{' '}
                  {ecr.checkins.consultations[0].clinicalNotes.observation}
                </p>
                <p className="leading-relaxed text-slate-600">
                  <strong className="text-slate-800">Next Plan:</strong>{' '}
                  {ecr.checkins.consultations[0].clinicalNotes.nextSessionPlan}
                </p>
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Up Next in Your Growth Plan
              </h3>
              <button
                type="button"
                onClick={() => setActiveSection('curriculum')}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                View all 12 months
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {nextModules.map((mod) => (
                <div
                  key={mod.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-teal-700">
                      <span>Month {mod.monthNumber}</span>
                      <span>·</span>
                      <span className="uppercase">{mod.type.replace('_', ' ')}</span>
                    </div>
                    <h4 className="mt-1 font-display text-sm font-bold text-slate-900">
                      {mod.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">{mod.description}</p>
                  </div>
                  <StatusBadge status={mod.status} />
                </div>
              ))}
              {nextModules.length === 0 && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>All 12 Living Growth Plan modules completed!</span>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
