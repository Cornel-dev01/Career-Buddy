import React, { useEffect, useState } from 'react';
import {
  Stethoscope,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
  ShieldAlert,
  GitBranch,
  Check,
  Clock,
  X,
} from 'lucide-react';
import { CURATED_CAREER_DATABASE } from '../../../shared/data/careerDatabase';
import { useMockStore } from '../../../shared/store/mockStore';
import { StatusBadge } from '../../../shared/components/StatusBadge';

export const DoctorCheckinsHub: React.FC = () => {
  const {
    ecr,
    courseCorrectRoadmap,
    updateClinicalNote,
    toggleConsultationActionItem,
  } = useMockStore();
  const { checkins, curriculum, diagnosis, learner } = ecr;

  const [showCourseCorrect, setShowCourseCorrect] = useState(false);
  const [versionTitle, setVersionTitle] = useState(
    'Targeted Course Correction: Aligning Q3 Build Scope'
  );
  const [reason, setReason] = useState(
    `Adjusted upcoming module pacing based on ${learner.preferredName}’s latest Pulse Check so Term 4 prep stays calm.`
  );
  const [pivotCareerId, setPivotCareerId] = useState<string>('');
  const [swapModuleId, setSwapModuleId] = useState<string>(
    curriculum.growthPlanModules.find((m) => m.status !== 'completed')?.id ?? ''
  );
  const [replacementTitle, setReplacementTitle] = useState(
    'Calm-Math & Sensor Data Mini-Sprint (25-Min Blocks)'
  );
  const [replacementCareerTag, setReplacementCareerTag] = useState('Biomedical Engineer');
  const [correctionSaved, setCorrectionSaved] = useState(false);

  // Sync draft defaults whenever the selected caseload student changes
  useEffect(() => {
    setReason(
      `Adjusted upcoming module pacing based on ${learner.preferredName}’s latest Pulse Check so Term 4 prep stays calm.`
    );
    setSwapModuleId(
      curriculum.growthPlanModules.find((m) => m.status !== 'completed')?.id ?? ''
    );
    setShowCourseCorrect(false);
    setCorrectionSaved(false);
  }, [learner.id, learner.preferredName, curriculum.growthPlanModules]);

  // Auto-Builder data pulls
  const latestPulse = checkins.latestPulseCheck;
  const baselinePoint = checkins.trendHistory[0];
  const anxietyDelta = baselinePoint ? latestPulse.anxiety - baselinePoint.anxiety : 0;
  const confidenceDelta = baselinePoint
    ? latestPulse.confidence - baselinePoint.confidence
    : 0;

  const recentlyCompletedModules = curriculum.growthPlanModules
    .filter((m) => m.status === 'completed')
    .slice(-3)
    .reverse();

  const overdueOrActiveModules = curriculum.growthPlanModules.filter(
    (m) => m.status === 'in_progress' || (m.status === 'not_started' && m.monthNumber <= 9)
  );

  const incompleteMicroTasks = diagnosis.reports
    .filter((r) => r.isSelectedPath)
    .flatMap((r) =>
      r.assignedExplorationMicroTasks
        .filter((t) => t.status !== 'completed')
        .map((t) => ({ career: r.title, ...t }))
    );

  const openActionItems = checkins.consultations.flatMap((c) =>
    c.actionItems
      .filter((a) => !a.done)
      .map((a) => ({ session: c.monthLabel, ...a }))
  );

  const currentVersion =
    checkins.roadmapVersions[checkins.roadmapVersions.length - 1]?.version ?? 'v1.2';

  const handleApplyCourseCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    courseCorrectRoadmap({
      title: versionTitle,
      reason,
      swapModuleId: swapModuleId || undefined,
      replacementTitle: swapModuleId ? replacementTitle : undefined,
      replacementCareerTag,
      pivotCareerId: pivotCareerId || undefined,
    });
    setShowCourseCorrect(false);
    setCorrectionSaved(true);
    window.setTimeout(() => setCorrectionSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Doctor Check-In Hub Header */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Stage 4 · Check-Ins &amp; Session Agenda
              </span>
              <StatusBadge status={checkins.status} />
              <span className="rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-bold text-white">
                Roadmap {currentVersion}
              </span>
            </div>
            <h1 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)] sm:text-2xl">
              Clinical Check-In Hub &amp; Agenda Auto-Builder
            </h1>
            <p className="mt-1 text-xs text-[var(--cb-text-muted)] sm:text-sm">
              Next session with {learner.name}:{' '}
              <strong className="text-[var(--cb-text)]">
                {checkins.nextScheduledSession.date} ·{' '}
                {checkins.nextScheduledSession.time}
              </strong>{' '}
              ({checkins.nextScheduledSession.mode})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCourseCorrect((p) => !p)}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Course Correct Roadmap</span>
          </button>
        </div>

        {correctionSaved && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
            <span>
              Roadmap course-corrected to <strong>{currentVersion}</strong>! New version snapshot saved.
            </span>
          </div>
        )}
      </section>

      {/* Course Correct Roadmap Panel */}
      {showCourseCorrect && (
        <section className="rounded-2xl border-2 border-teal-500/60 bg-teal-50/40 p-5 shadow-xs sm:p-6 dark:bg-teal-500/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Clinical Intervention · New Snapshot ({`v1.${checkins.roadmapVersions.length}`})
              </span>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--cb-text)]">
                Course Correct {learner.preferredName}&apos;s Roadmap
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowCourseCorrect(false)}
              aria-label="Close course correction panel"
              className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] p-1.5 text-[var(--cb-text-muted)] hover:text-[var(--cb-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleApplyCourseCorrection} className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4">
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Option A: Pivot Primary Career Path (Optional)
                </label>
                <select
                  value={pivotCareerId}
                  onChange={(e) => setPivotCareerId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                >
                  <option value="">Keep current active career path(s)</option>
                  {CURATED_CAREER_DATABASE.map((c) => (
                    <option key={c.id} value={c.id}>
                      Pivot to: {c.title} ({c.matchScore}% match)
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4">
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Option B: Swap Out an Upcoming LMS Module
                </label>
                <select
                  value={swapModuleId}
                  onChange={(e) => setSwapModuleId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                >
                  <option value="">Do not swap modules</option>
                  {curriculum.growthPlanModules
                    .filter((m) => m.status !== 'completed')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        Month {m.monthNumber}: {m.title}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {swapModuleId && (
              <div className="grid gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[var(--cb-text)]">
                    Replacement Module Title
                  </label>
                  <input
                    type="text"
                    value={replacementTitle}
                    onChange={(e) => setReplacementTitle(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--cb-text)]">
                    Career Tag
                  </label>
                  <input
                    type="text"
                    value={replacementCareerTag}
                    onChange={(e) => setReplacementCareerTag(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Version Snapshot Title
                </label>
                <input
                  type="text"
                  value={versionTitle}
                  onChange={(e) => setVersionTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Clinical Rationale (Logged in Version Timeline)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCourseCorrect(false)}
                className="min-h-[38px] rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-4 py-2 text-xs font-semibold text-[var(--cb-text)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Save Course Correction Snapshot
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Session Agenda Auto-Builder */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-border)] pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <div>
              <h2 className="font-display text-base font-bold text-[var(--cb-text)] sm:text-lg">
                Session Agenda Auto-Builder (30-Min Clinical Guide)
              </h2>
              <p className="text-xs text-[var(--cb-text-muted)]">
                Auto-synthesized from {learner.preferredName}&apos;s latest Pulse Check, completed modules, and open tasks.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
            <Clock className="h-3.5 w-3.5" /> 30-Min Structure
          </span>
        </div>

        {/* 3 Auto-Pulled Signal Columns */}
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {/* 1. Latest Pulse Check */}
          <div className="rounded-2xl border border-teal-300/60 bg-teal-50/40 p-4 text-xs dark:border-teal-500/30 dark:bg-teal-500/10">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold uppercase tracking-wide text-teal-900 dark:text-teal-200">
                1. Latest Pulse Check
              </span>
              <span className="rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-0.5 text-[10px] font-semibold text-teal-800 dark:text-teal-200">
                {latestPulse.submittedAt}
              </span>
            </div>
            <p className="mt-2 font-display text-base font-bold text-[var(--cb-text)]">
              Mood: {latestPulse.moodLabel}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-lg border border-amber-300/60 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                Anxiety {latestPulse.anxiety}/10 ({anxietyDelta <= 0 ? anxietyDelta : `+${anxietyDelta}`} vs baseline)
              </span>
              <span className="rounded-lg border border-emerald-300/60 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                Confidence {latestPulse.confidence}/10 ({confidenceDelta >= 0 ? `+${confidenceDelta}` : confidenceDelta} vs baseline)
              </span>
            </div>
            <p className="mt-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 italic text-[var(--cb-text)]">
              &ldquo;{latestPulse.note}&rdquo;
            </p>
          </div>

          {/* 2. Recently Completed Modules */}
          <div className="rounded-2xl border border-emerald-300/60 bg-emerald-50/40 p-4 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <p className="font-bold uppercase tracking-wide text-emerald-900 dark:text-emerald-200">
              2. Recently Completed Modules ({recentlyCompletedModules.length})
            </p>
            <ul className="mt-3 space-y-2">
              {recentlyCompletedModules.map((m) => (
                <li
                  key={m.id}
                  className="flex items-start gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--cb-text)]">{m.title}</p>
                    <p className="text-[11px] text-[var(--cb-text-muted)]">
                      Month {m.monthNumber} · {m.careerTag}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Overdue / Active Tasks */}
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50/40 p-4 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
            <p className="font-bold uppercase tracking-wide text-amber-900 dark:text-amber-200">
              3. Overdue &amp; Open Tasks (
              {overdueOrActiveModules.length +
                incompleteMicroTasks.length +
                openActionItems.length}
              )
            </p>
            <div className="mt-3 space-y-2">
              {overdueOrActiveModules.slice(0, 2).map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--cb-text)]">{m.title}</p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Month {m.monthNumber} · {m.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              ))}
              {incompleteMicroTasks.slice(0, 1).map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--cb-text)]">{t.title}</p>
                    <p className="text-[11px] text-[var(--cb-text-muted)]">
                      Diagnosis Micro-Task ({t.career})
                    </p>
                  </div>
                </div>
              ))}
              {openActionItems.slice(0, 1).map((a) => (
                <div
                  key={a.id}
                  className="flex items-start gap-2 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--cb-text)]">{a.text}</p>
                    <p className="text-[11px] text-[var(--cb-text-muted)]">
                      From {a.session}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Auto-Generated 30-Min Timebox */}
        <div className="mt-5 grid gap-3 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="font-bold text-teal-700 dark:text-teal-300">00–05 min · Pulse</span>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              Validate &ldquo;{latestPulse.moodLabel}&rdquo; check-in &amp; unpack current stressors.
            </p>
          </div>
          <div>
            <span className="font-bold text-emerald-700 dark:text-emerald-300">05–15 min · Wins</span>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              Celebrate {recentlyCompletedModules[0]?.title ?? 'recent wins'}.
            </p>
          </div>
          <div>
            <span className="font-bold text-amber-700 dark:text-amber-300">15–25 min · Unblock</span>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              Scope {overdueOrActiveModules[0]?.title ?? 'next build'} into calm steps.
            </p>
          </div>
          <div>
            <span className="font-bold text-teal-700 dark:text-teal-300">25–30 min · Roadmap</span>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              Confirm {currentVersion} milestones &amp; agree 1–2 action steps.
            </p>
          </div>
        </div>
      </section>

      {/* Consultation History + Private Clinical Notes */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
          Consultation History &amp; Confidential Clinical Notes
        </h2>

        {checkins.consultations.map((session) => (
          <article
            key={session.id}
            className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <span className="text-xs font-semibold text-[var(--cb-text-muted)]">
                  {session.monthLabel} · {session.date} · {session.mode}
                </span>
                <h3 className="font-display text-base font-bold text-[var(--cb-text)]">
                  {session.sessionTitle}
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {session.actionItems.map((ai) => (
                  <button
                    key={ai.id}
                    type="button"
                    onClick={() => toggleConsultationActionItem(session.id, ai.id)}
                    className={`rounded-full border px-2.5 py-1 text-left text-[11px] font-medium ${
                      ai.done
                        ? 'border-emerald-300/60 bg-emerald-50 text-emerald-800 line-through dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'border-amber-300/60 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200'
                    }`}
                  >
                    {ai.text}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-2 text-xs text-[var(--cb-text-muted)]">
              {session.sharedSummary}
            </p>

            {/* Confidential Clinical Notes */}
            <div className="mt-4 rounded-2xl border border-teal-300/60 bg-teal-50/40 p-4 dark:border-teal-500/30 dark:bg-teal-500/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-950 dark:text-teal-200">
                  <Lock className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
                  Private Clinical Notes (Hidden in Learner View)
                </span>
                <div className="flex items-center gap-1.5 text-xs">
                  <ShieldAlert className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
                  <select
                    value={session.clinicalNotes.riskFlag}
                    onChange={(e) =>
                      updateClinicalNote(session.id, {
                        riskFlag: e.target.value as 'low' | 'watch' | 'moderate',
                      })
                    }
                    className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-1 text-xs font-semibold text-[var(--cb-text)] outline-none focus:border-teal-500"
                  >
                    <option value="low">Risk: Low</option>
                    <option value="watch">Risk: Watch</option>
                    <option value="moderate">Risk: Moderate</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 grid gap-3 text-xs md:grid-cols-2">
                <div>
                  <label className="font-semibold text-teal-950 dark:text-teal-200">
                    Observation
                  </label>
                  <textarea
                    rows={2}
                    value={session.clinicalNotes.observation}
                    onChange={(e) =>
                      updateClinicalNote(session.id, { observation: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="font-semibold text-teal-950 dark:text-teal-200">
                    Next Session Strategy
                  </label>
                  <textarea
                    rows={2}
                    value={session.clinicalNotes.nextSessionPlan}
                    onChange={(e) =>
                      updateClinicalNote(session.id, {
                        nextSessionPlan: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
