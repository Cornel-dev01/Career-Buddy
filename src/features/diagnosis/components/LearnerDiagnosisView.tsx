import React, { Suspense, useState } from 'react';
import {
  Compass,
  Sparkles,
  Clock,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  Banknote,
  Star,
  ArrowRight,
  X,
  Check,
  Bookmark,
  MessageSquareText,
  Target,
  Zap,
} from 'lucide-react';
import {
  getCareerPathTotalPoints,
  getMicroTaskPoints,
  useMockStore,
} from '../../../shared/store/mockStore';
import { CareerPossibilityReport } from '../../../shared/types/ecr';
import { evaluateSubjectMatches } from '../../../shared/utils/subjectMatch';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';

const CareerConstellation3D = React.lazy(() =>
  import('../../../shared/components/three/CareerConstellation3D').then((m) => ({
    default: m.CareerConstellation3D,
  }))
);

export const LearnerDiagnosisView: React.FC = () => {
  const {
    ecr,
    rewards,
    toggleCareerSelectedPath,
    toggleCareerShortlist,
    completeMicroTaskWithReflection,
    setMicroTaskStatus,
    setActiveSection,
  } = useMockStore();
  const { diagnosis } = ecr;

  const [openReportId, setOpenReportId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'quest' | 'subjects' | 'future'>('quest');
  const [reflectionDrafts, setReflectionDrafts] = useState<Record<string, string>>({});

  const openCareerDrawer = (reportId: string) => {
    setOpenReportId(reportId);
    setDrawerTab('quest');
  };

  const activeDrawerReport: CareerPossibilityReport | undefined =
    diagnosis.reports.find((r) => r.id === openReportId);

  const selectedPrimaryReports = diagnosis.reports.filter((r) => r.isSelectedPath);

  const handleReflectionSubmit = (
    reportId: string,
    taskId: string,
    existingReflection?: string
  ) => {
    const draft = (reflectionDrafts[taskId] ?? existingReflection ?? '').trim();
    const finalNote =
      draft || 'Completed exploration task and noted key takeaways for Dr. Sarah.';
    completeMicroTaskWithReflection(reportId, taskId, finalNote);
  };

  return (
    <div className="space-y-6">
      {/* 3D Interactive Career Constellation */}
      <Suspense
        fallback={
          <div className="flex h-56 items-center justify-center rounded-2xl border border-indigo-500/30 bg-[#090D16] font-game text-xs text-indigo-300">
            Loading 3D Career Constellation...
          </div>
        }
      >
        <CareerConstellation3D
          reports={diagnosis.reports}
          activeReportId={openReportId ?? undefined}
          onSelectReport={(id) => openCareerDrawer(id)}
          reducedMotion={rewards.reducedMotion3D}
        />
      </Suspense>

      {/* Stage Header & Primary Path Trigger Banner */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                <Compass className="h-3.5 w-3.5" />
                Stage 2 · Career Possibility Report
              </span>
              <StatusBadge status={diagnosis.status} />
              <span className="text-xs text-slate-500">
                Prescribed by {ecr.learner.mentorName} · {diagnosis.publishedAt}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Your Tailored Career Possibility Report
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              {diagnosis.diagnosticSummary}
            </p>
          </div>

          {/* Stage 3 Trigger Box */}
          <div className="shrink-0 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 lg:min-w-[280px]">
            <div className="flex items-center justify-between text-xs font-bold text-teal-900">
              <span>Primary Paths Selected</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-teal-800 ring-1 ring-teal-200">
                {selectedPrimaryReports.length}/2
              </span>
            </div>
            <p className="mt-1 text-[11px] text-teal-900/80">
              {selectedPrimaryReports.length > 0
                ? selectedPrimaryReports.map((r) => r.title).join(' + ')
                : 'Open any card and select 1 or 2 Primary Paths'}
            </p>
            <button
              type="button"
              disabled={selectedPrimaryReports.length === 0}
              onClick={() => setActiveSection('curriculum')}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Generate Stage 3 Curriculum</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Career Possibility Cards */}
      <section className="grid gap-5 md:grid-cols-2">
        {diagnosis.reports.map((report) => {
          const subjectEvals = evaluateSubjectMatches(
            report.requiredHighSchoolSubjects,
            ecr
          );
          const matchedCount = subjectEvals.filter((s) => s.status !== 'gap').length;
          const totalTasks = report.assignedExplorationMicroTasks.length;
          const completedTasks = report.assignedExplorationMicroTasks.filter(
            (t) => t.status === 'completed'
          ).length;
          const totalEffortMinutes = report.assignedExplorationMicroTasks.reduce(
            (total, task) => total + task.estimatedMinutes,
            0
          );
          const effortLevel = report.explorationEffort ?? 'moderate';
          const effortLabel =
            effortLevel.charAt(0).toUpperCase() + effortLevel.slice(1);
          const formatEffortTime = (minutes: number) => {
            const hours = Math.floor(minutes / 60);
            const remainingMinutes = minutes % 60;
            if (hours === 0) return `${minutes} min`;
            if (remainingMinutes === 0) return `${hours} hr`;
            return `${hours} hr ${remainingMinutes} min`;
          };

          return (
            <article
              key={report.id}
              onClick={() => setOpenReportId(report.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setOpenReportId(report.id);
                }
              }}
              className={`group flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${
                report.isSelectedPath
                  ? 'border-teal-500 ring-2 ring-teal-500/20'
                  : 'border-slate-200/90 hover:border-indigo-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                      {report.cluster}
                    </span>
                    <h2 className="mt-1 font-display text-xl font-bold text-slate-900 group-hover:text-teal-800">
                      {report.title}
                    </h2>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 font-display text-xs font-bold text-emerald-800">
                      {report.matchScore}% Match
                    </span>
                    {report.isSelectedPath && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Star className="h-3 w-3" /> Primary Path
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-sm text-slate-600">{report.tagline}</p>

                {/* Doctor Note Pill */}
                <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs text-slate-700">
                  <strong className="text-slate-900">Why Dr. Sarah matched this:</strong>{' '}
                  {report.clinicalFitRationale}
                </div>

                {/* Quick Metrics Row */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="font-semibold text-slate-400">Subjects</p>
                    <p className="mt-0.5 font-bold text-slate-800">
                      {matchedCount}/{subjectEvals.length} aligned
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="font-semibold text-slate-400">Outlook</p>
                    <p className="mt-0.5 font-bold text-emerald-700">
                      {report.industryOutlook.demandLevel}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="font-semibold text-slate-400">Micro-Tasks</p>
                    <p className="mt-0.5 font-bold text-indigo-700">
                      {completedTasks}/{totalTasks} done
                    </p>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-amber-50 p-2.5">
                    <p className="font-semibold text-amber-700">Estimated Effort</p>
                    <p className="mt-0.5 font-bold text-amber-900">
                      {formatEffortTime(totalEffortMinutes)} · {effortLabel}
                    </p>
                  </div>
                  <div className="rounded-xl bg-teal-50 p-2.5">
                    <p className="font-semibold text-teal-700">Potential Points</p>
                    <p className="mt-0.5 font-bold text-teal-900">
                      Up to +{getCareerPathTotalPoints(report)} points
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div
                className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCareerSelectedPath(report.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      report.isSelectedPath
                        ? 'bg-teal-700 text-white hover:bg-teal-800'
                        : 'border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {report.isSelectedPath
                      ? 'Primary Path Selected'
                      : 'Select as Primary Path'}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCareerShortlist(report.id)}
                    aria-label="Toggle shortlist"
                    className={`rounded-xl border p-1.5 transition ${
                      report.isShortlisted
                        ? 'border-amber-300 bg-amber-50 text-amber-800'
                        : 'border-slate-200 text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenReportId(report.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                >
                  <span>Explore &amp; Tasks</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Detailed Career Drawer / Modal */}
      {activeDrawerReport && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setOpenReportId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeDrawerReport.title} career quest card`}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col border-l border-teal-500/25 bg-white shadow-2xl"
          >
            {/* Gamified Drawer Header */}
            <div className="border-b border-slate-200 bg-slate-50/90 px-6 py-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 font-game text-[11px] font-bold text-indigo-500">
                      {activeDrawerReport.cluster}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-game text-[11px] font-bold text-emerald-500">
                      {activeDrawerReport.matchScore}% Great Fit
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                    {activeDrawerReport.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {activeDrawerReport.tagline}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenReportId(null)}
                  aria-label="Close career quest card"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 3-Tab Progressive Disclosure Bar */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerTab('quest')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-game text-xs font-bold transition ${
                    drawerTab === 'quest'
                      ? 'bg-teal-600 text-white shadow'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-400'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Quest &amp; Tasks</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('subjects')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-game text-xs font-bold transition ${
                    drawerTab === 'subjects'
                      ? 'bg-teal-600 text-white shadow'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-400'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Power-Ups</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('future')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-game text-xs font-bold transition ${
                    drawerTab === 'future'
                      ? 'bg-teal-600 text-white shadow'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-400'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Future &amp; Pay</span>
                </button>
              </div>
            </div>

            {/* Drawer Scrollable Body (Only 1 Focused Tab at a Time) */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {drawerTab === 'quest' && (
                <>
                  {/* Bite-sized Day in the Life */}
                  <section className="hud-panel p-4">
                    <h3 className="flex items-center gap-2 font-game text-xs font-bold uppercase tracking-wider text-teal-500">
                      <Clock className="h-4 w-4" />
                      A Day in This Career
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {activeDrawerReport.dayInTheLifeSummary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeDrawerReport.keySkills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-teal-500/25 bg-teal-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-teal-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>

                  {/* Playable Micro-Task Quests */}
                  <section>
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-2 font-game text-xs font-bold uppercase tracking-wider text-amber-500">
                        <Target className="h-4 w-4" />
                        Try-It Mini Quests
                      </h3>
                      <span className="text-[11px] text-slate-500">
                        Complete to earn XP &amp; Coins
                      </span>
                    </div>

                    <div className="mt-3 space-y-3">
                      {activeDrawerReport.assignedExplorationMicroTasks.map((task) => {
                        const draftValue =
                          reflectionDrafts[task.id] ?? task.learnerReflection ?? '';

                        return (
                          <div
                            key={task.id}
                            className="hud-panel p-4 text-xs"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 font-game text-[10px] font-bold text-indigo-500">
                                    {task.weekLabel ?? 'Quest'}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    ~{task.estimatedMinutes} min
                                  </span>
                                </div>
                                <h4 className="mt-1 font-display text-sm font-bold text-slate-900">
                                  {task.title}
                                </h4>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <PointRewardPill
                                  size="sm"
                                  points={getMicroTaskPoints(activeDrawerReport)}
                                  earned={rewards.rewardedTaskIds.includes(
                                    `microtask:${task.id}`
                                  )}
                                />
                                <StatusBadge status={task.status} />
                              </div>
                            </div>

                            <p className="mt-1.5 text-slate-600">{task.description}</p>

                            {task.status === 'completed' ? (
                              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                                    <MessageSquareText className="h-3.5 w-3.5" />
                                    Your Note {task.completedAt ? `(${task.completedAt})` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMicroTaskStatus(
                                        activeDrawerReport.id,
                                        task.id,
                                        'in_progress'
                                      )
                                    }
                                    className="text-[11px] font-semibold text-teal-600 hover:underline"
                                  >
                                    Edit note
                                  </button>
                                </div>
                                <p className="mt-1 text-slate-700">
                                  {task.learnerReflection || 'Quest completed!'}
                                </p>
                              </div>
                            ) : (
                              <div className="mt-3 space-y-2">
                                <textarea
                                  rows={2}
                                  value={draftValue}
                                  onChange={(e) =>
                                    setReflectionDrafts((prev) => ({
                                      ...prev,
                                      [task.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="What did you discover or enjoy? (1–2 sentences)"
                                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 outline-none focus:border-teal-500"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleReflectionSubmit(
                                        activeDrawerReport.id,
                                        task.id,
                                        task.learnerReflection
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2 font-game text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Complete Quest
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}

              {drawerTab === 'subjects' && (
                <section className="space-y-3">
                  <div>
                    <h3 className="flex items-center gap-2 font-game text-xs font-bold uppercase tracking-wider text-teal-500">
                      <BookOpen className="h-4 w-4" />
                      School Subject Power-Ups
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Subjects that help you unlock this career path—no stress, grow at your own pace!
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {evaluateSubjectMatches(
                      activeDrawerReport.requiredHighSchoolSubjects,
                      ecr
                    ).map((item) => (
                      <div
                        key={item.subject}
                        className="hud-panel flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            {item.status === 'matched' ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : item.status === 'in_progress' ? (
                              <Target className="h-4 w-4 text-cyan-500" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-violet-500" />
                            )}
                            <span className="font-bold text-slate-900">
                              {item.subject}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              · Goal {item.targetGrade}
                            </span>
                          </div>
                          <p className="mt-0.5 pl-6 text-[11px] text-slate-500">
                            {item.note}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 font-game text-[10px] font-bold uppercase ${
                            item.status === 'matched'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : item.status === 'in_progress'
                              ? 'bg-cyan-500/15 text-cyan-500'
                              : 'bg-violet-500/15 text-violet-500'
                          }`}
                        >
                          {item.status === 'matched'
                            ? 'Ready!'
                            : item.status === 'in_progress'
                            ? 'Level-Up Goal'
                            : 'Bonus Subject'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {drawerTab === 'future' && (
                <div className="space-y-4">
                  {/* Visual Pay Progression Ladder */}
                  <section className="hud-panel p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-game text-xs font-bold uppercase tracking-wider text-teal-500">
                      <Banknote className="h-4 w-4" />
                      Pay Growth Ladder
                    </p>
                    <div className="mt-3 space-y-2.5">
                      {[
                        { label: 'Starter', value: activeDrawerReport.salaryBands.entry, width: '40%', bar: 'bg-teal-500' },
                        { label: 'Mid-Level', value: activeDrawerReport.salaryBands.mid, width: '70%', bar: 'bg-cyan-500' },
                        { label: 'Senior Pro', value: activeDrawerReport.salaryBands.senior, width: '100%', bar: 'bg-amber-500' },
                      ].map((tier) => (
                        <div key={tier.label} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">{tier.label}</span>
                            <span className="font-bold text-slate-900">{tier.value}</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div className={`h-full rounded-full ${tier.bar}`} style={{ width: tier.width }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Future Demand Meter */}
                  <section className="hud-panel p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-game text-xs font-bold uppercase tracking-wider text-emerald-500">
                      <TrendingUp className="h-4 w-4" />
                      Future Job Demand
                    </p>
                    <p className="mt-2 font-display text-sm font-bold text-emerald-500">
                      {activeDrawerReport.industryOutlook.growthRate} ·{' '}
                      {activeDrawerReport.industryOutlook.demandLevel}
                    </p>
                    <p className="mt-1.5 leading-relaxed text-slate-600">
                      {activeDrawerReport.industryOutlook.summary}
                    </p>
                    <ul className="mt-2.5 list-disc space-y-1 pl-4 text-[11px] text-slate-500">
                      {activeDrawerReport.industryOutlook.trends.slice(0, 2).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}
            </div>

            {/* Simplified Sticky Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => toggleCareerSelectedPath(activeDrawerReport.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-game text-xs font-bold transition ${
                  activeDrawerReport.isSelectedPath
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-teal-400 bg-white text-teal-700 hover:bg-teal-50'
                }`}
              >
                <Star className="h-4 w-4" />
                {activeDrawerReport.isSelectedPath
                  ? 'Picked! ✓'
                  : 'Pick This Career'}
              </button>

              <button
                type="button"
                disabled={selectedPrimaryReports.length === 0}
                onClick={() => {
                  setOpenReportId(null);
                  setActiveSection('curriculum');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 px-5 py-2.5 font-game text-xs font-bold uppercase tracking-wider text-slate-950 shadow transition hover:brightness-110 disabled:opacity-50"
              >
                <span>Go to Learning Plan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
