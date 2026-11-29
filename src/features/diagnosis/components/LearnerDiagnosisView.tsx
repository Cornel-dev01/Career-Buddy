import React, { useState } from 'react';
import {
  Compass,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BookOpen,
  Banknote,
  Star,
  ArrowRight,
  X,
  Check,
  Bookmark,
  MessageSquareText,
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
  const [reflectionDrafts, setReflectionDrafts] = useState<Record<string, string>>({});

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
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
          onClick={() => setOpenReportId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeDrawerReport.title} detailed report`}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                    {activeDrawerReport.cluster}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {activeDrawerReport.matchScore}% Clinical Match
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
                aria-label="Close career detail drawer"
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Day in the Life */}
              <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                  <Clock className="h-4 w-4 text-teal-700" />
                  Day-in-the-Life Overview
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {activeDrawerReport.dayInTheLifeSummary}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {activeDrawerReport.keySkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>

              {/* Required High School Subjects (Matches & Gaps) */}
              <section>
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-indigo-700" />
                  Required High School Subjects vs. Your Current Subjects
                </h3>
                <div className="mt-3 space-y-2">
                  {evaluateSubjectMatches(
                    activeDrawerReport.requiredHighSchoolSubjects,
                    ecr
                  ).map((item) => (
                    <div
                      key={item.subject}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                        item.status === 'matched'
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : item.status === 'in_progress'
                          ? 'border-amber-200 bg-amber-50/50'
                          : 'border-rose-200 bg-rose-50/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          {item.status === 'matched' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                          )}
                          <span className="font-bold text-slate-900">
                            {item.subject}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            · Target {item.targetGrade}
                          </span>
                        </div>
                        <p className="mt-0.5 pl-6 text-[11px] text-slate-600">
                          {item.note}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          item.status === 'matched'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'in_progress'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.status === 'matched'
                          ? 'Subject Match'
                          : item.status === 'in_progress'
                          ? 'Needs Lift'
                          : 'Subject Gap'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Industry Outlook & Salary Bands */}
              <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <TrendingUp className="h-4 w-4 text-emerald-700" />
                    Industry Outlook
                  </p>
                  <p className="mt-1.5 font-semibold text-emerald-700">
                    {activeDrawerReport.industryOutlook.growthRate} ·{' '}
                    {activeDrawerReport.industryOutlook.demandLevel}
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-600">
                    {activeDrawerReport.industryOutlook.summary}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-600">
                    {activeDrawerReport.industryOutlook.trends.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <Banknote className="h-4 w-4 text-teal-700" />
                    Salary Expectations
                  </p>
                  <dl className="mt-2.5 space-y-2">
                    <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                      <dt className="text-slate-500">Entry Level</dt>
                      <dd className="font-semibold text-slate-800">
                        {activeDrawerReport.salaryBands.entry}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                      <dt className="text-slate-500">Mid Career</dt>
                      <dd className="font-semibold text-slate-800">
                        {activeDrawerReport.salaryBands.mid}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Senior</dt>
                      <dd className="font-semibold text-slate-800">
                        {activeDrawerReport.salaryBands.senior}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[10px] text-slate-400">
                    {activeDrawerReport.salaryBands.currencyNote}
                  </p>
                </div>
              </section>

              {/* Assigned Exploration Micro-Tasks with Reflection Completion */}
              <section>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                    <Sparkles className="h-4 w-4 text-amber-600" />
                    2-Week Exploration Micro-Tasks
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Type a quick reflection to complete
                  </span>
                </div>

                <div className="mt-3 space-y-3">
                  {activeDrawerReport.assignedExplorationMicroTasks.map((task) => {
                    const draftValue =
                      reflectionDrafts[task.id] ?? task.learnerReflection ?? '';

                    return (
                      <div
                        key={task.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                                {task.weekLabel ?? 'Week 1'}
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
                          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-900">
                                <MessageSquareText className="h-3.5 w-3.5" />
                                Your Reflection {task.completedAt ? `(${task.completedAt})` : ''}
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
                                className="text-[11px] font-semibold text-teal-800 hover:underline"
                              >
                                Edit reflection
                              </button>
                            </div>
                            <p className="mt-1 text-emerald-950">
                              {task.learnerReflection || 'Marked complete.'}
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
                              placeholder="Write 1–2 quick takeaways or how this task felt..."
                              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-800 outline-none focus:border-teal-500"
                            />
                            <div className="flex items-center justify-end gap-2">
                              {task.status === 'not_started' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMicroTaskStatus(
                                      activeDrawerReport.id,
                                      task.id,
                                      'in_progress'
                                    )
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Start Task
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleReflectionSubmit(
                                    activeDrawerReport.id,
                                    task.id,
                                    task.learnerReflection
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Complete Micro-Task
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Drawer Sticky Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => toggleCareerSelectedPath(activeDrawerReport.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  activeDrawerReport.isSelectedPath
                    ? 'bg-teal-700 text-white hover:bg-teal-800'
                    : 'border border-teal-300 bg-white text-teal-800 hover:bg-teal-50'
                }`}
              >
                <Star className="h-4 w-4" />
                {activeDrawerReport.isSelectedPath
                  ? 'Selected as Primary Path (Click to Remove)'
                  : 'Select as Primary Path'}
              </button>

              <button
                type="button"
                disabled={selectedPrimaryReports.length === 0}
                onClick={() => {
                  setOpenReportId(null);
                  setActiveSection('curriculum');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50"
              >
                <span>Trigger Stage 3: Curriculum ({selectedPrimaryReports.length}/2)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
