import React, { useEffect, useState } from 'react';
import {
  Stethoscope,
  Check,
  Plus,
  Trash2,
  Send,
  Sparkles,
  HeartPulse,
  Clock,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { CURATED_CAREER_DATABASE } from '../../../shared/data/careerDatabase';
import { useMockStore } from '../../../shared/store/mockStore';
import { CareerPossibilityReport, ExplorationMicroTask } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';

export const DoctorDiagnosisView: React.FC = () => {
  const { ecr, mentorProfile, publishDiagnosis } = useMockStore();
  const { diagnosis, discovery, learner } = ecr;
  const mentorName = mentorProfile?.name || learner.mentorName;

  // Draft diagnosis state initialized from currently published reports
  const [diagnosticSummary, setDiagnosticSummary] = useState(
    diagnosis.diagnosticSummary
  );
  const [draftReports, setDraftReports] = useState<CareerPossibilityReport[]>(() =>
    structuredClone(diagnosis.reports)
  );
  const [activeEditId, setActiveEditId] = useState<string>(
    diagnosis.reports[0]?.id ?? CURATED_CAREER_DATABASE[0].id
  );
  const [publishedToast, setPublishedToast] = useState(false);

  // Sync draft editor whenever active caseload student changes
  useEffect(() => {
    setDiagnosticSummary(diagnosis.diagnosticSummary);
    setDraftReports(structuredClone(diagnosis.reports));
    setActiveEditId(diagnosis.reports[0]?.id ?? CURATED_CAREER_DATABASE[0].id);
    setPublishedToast(false);
  }, [learner.id, diagnosis.diagnosticSummary, diagnosis.reports]);

  // Micro-task draft inputs per active edited career
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskWeek, setNewTaskWeek] = useState<'Week 1' | 'Week 2'>('Week 1');
  const [newTaskMinutes, setNewTaskMinutes] = useState(20);

  const selectedIds = new Set(draftReports.map((r) => r.id));
  const selectedCount = draftReports.length;
  const isOptimalCount = selectedCount >= 3 && selectedCount <= 5;

  const activeReport =
    draftReports.find((r) => r.id === activeEditId) ?? draftReports[0];

  const handleToggleCareerFromDb = (career: CareerPossibilityReport) => {
    if (selectedIds.has(career.id)) {
      const next = draftReports.filter((r) => r.id !== career.id);
      setDraftReports(next);
      if (activeEditId === career.id && next[0]) {
        setActiveEditId(next[0].id);
      }
    } else {
      if (draftReports.length >= 5) return;
      const cloned = structuredClone(career);
      setDraftReports([...draftReports, cloned]);
      setActiveEditId(cloned.id);
    }
  };

  const updateReportRationale = (reportId: string, rationale: string) => {
    setDraftReports((prev) =>
      prev.map((r) =>
        r.id === reportId ? { ...r, clinicalFitRationale: rationale } : r
      )
    );
  };

  const addMicroTaskToReport = (
    reportId: string,
    task: Omit<ExplorationMicroTask, 'id' | 'status'>
  ) => {
    if (!task.title.trim()) return;
    setDraftReports((prev) =>
      prev.map((r) =>
        r.id !== reportId
          ? r
          : {
              ...r,
              assignedExplorationMicroTasks: [
                ...r.assignedExplorationMicroTasks,
                {
                  ...task,
                  id: `mt-custom-${Date.now()}`,
                  status: 'not_started',
                },
              ],
            }
      )
    );
  };

  const handleAddCustomMicroTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport || !newTaskTitle.trim()) return;
    addMicroTaskToReport(activeReport.id, {
      title: newTaskTitle.trim(),
      description:
        newTaskDesc.trim() ||
        'Complete this 2-week exploration sprint and log 3 personal takeaways.',
      estimatedMinutes: newTaskMinutes,
      weekLabel: newTaskWeek,
    });
    setNewTaskTitle('');
    setNewTaskDesc('');
  };

  const removeMicroTask = (reportId: string, taskId: string) => {
    setDraftReports((prev) =>
      prev.map((r) =>
        r.id !== reportId
          ? r
          : {
              ...r,
              assignedExplorationMicroTasks: r.assignedExplorationMicroTasks.filter(
                (t) => t.id !== taskId
              ),
            }
      )
    );
  };

  const handlePublish = () => {
    if (draftReports.length === 0) return;
    publishDiagnosis({
      diagnosticSummary,
      reports: draftReports,
    });
    setPublishedToast(true);
    window.setTimeout(() => setPublishedToast(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Stethoscope className="h-3.5 w-3.5" />
                Stage 2 · Career Prescriptions
              </span>
              <StatusBadge status={diagnosis.status} />
              {diagnosis.publishedToLearner && (
                <span className="rounded-full border border-emerald-300/60 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                  Published {diagnosis.publishedAt}
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)] sm:text-2xl">
              Prescribe Career Paths for {learner.name}
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-[var(--cb-text-muted)] sm:text-sm">
              Review {learner.preferredName}&apos;s Discovery baseline, select 3–5 career possibilities from the curated database, customize why each fits, and prescribe 2-week Exploration Micro-Tasks.
            </p>
          </div>

          <div className="flex flex-col items-stretch gap-1.5 sm:items-start lg:items-end">
            <button
              type="button"
              onClick={handlePublish}
              disabled={draftReports.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Publish Diagnosis to {learner.preferredName}</span>
            </button>
            <span className="text-[11px] text-[var(--cb-text-muted)]">
              Syncs immediately to {learner.preferredName}&apos;s ECR &amp; localStorage
            </span>
          </div>
        </div>

        {publishedToast && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
            <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
            <span>
              Diagnosis published for {learner.name}! Updates are saved to their Career Possibility cards.
            </span>
          </div>
        )}
      </section>

      {/* Discovery Profile Snapshot */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-teal-700 dark:text-teal-300" />
            <h2 className="font-display text-sm font-bold text-[var(--cb-text)]">
              {learner.preferredName}&apos;s Discovery Profile Snapshot
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-amber-300/60 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
              Anxiety {discovery.emotionalMapping.anxietyLevel}/10
            </span>
            <span className="rounded-full border border-emerald-300/60 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
              Confidence {discovery.emotionalMapping.confidenceLevel}/10
            </span>
            {discovery.emotionalMapping.selectedMood && (
              <span className="rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                Mood: {discovery.emotionalMapping.selectedMood}
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 grid gap-3 text-xs md:grid-cols-3">
          <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3">
            <p className="font-bold text-[var(--cb-text)]">Loved Subjects</p>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              {discovery.intake.favoriteSubjects.length > 0
                ? discovery.intake.favoriteSubjects.join(' · ')
                : 'Not logged yet'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3">
            <p className="font-bold text-[var(--cb-text)]">Hobbies &amp; Energy</p>
            <p className="mt-1 text-[var(--cb-text-muted)]">
              {discovery.intake.hobbies.length > 0
                ? discovery.intake.hobbies.slice(0, 3).join(' · ')
                : 'Not logged yet'}
            </p>
          </div>
          <div className="rounded-xl border border-teal-300/60 bg-teal-50/50 p-3 dark:border-teal-500/30 dark:bg-teal-500/10">
            <p className="font-bold text-teal-950 dark:text-teal-200">Far-Fetched Dream</p>
            <p className="mt-1 line-clamp-2 text-teal-900 dark:text-teal-100">
              {discovery.intake.farFetchedDreams || 'Not logged yet'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Curated Career Database (Left) + Clinical Fit & 2-Week Micro-Tasks Editor (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Curated Database Selector */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
                1. Curated Career Database
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isOptimalCount
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                }`}
              >
                {selectedCount}/5 Selected (Aim 3–5)
              </span>
            </div>

            {!isOptimalCount && (
              <p className="mt-2 flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Clinical guideline: prescribe 3–5 possibilities so {learner.preferredName} avoids premature lock-in without overwhelm.
              </p>
            )}

            <div className="mt-4 space-y-2.5">
              {CURATED_CAREER_DATABASE.map((career) => {
                const isIncluded = selectedIds.has(career.id);
                const isEditing = activeReport?.id === career.id;
                return (
                  <div
                    key={career.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      isEditing
                        ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 dark:border-teal-400 dark:bg-teal-500/15'
                        : isIncluded
                        ? 'border-teal-300/70 bg-teal-50/30 dark:border-teal-500/35 dark:bg-teal-500/10'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (isIncluded) setActiveEditId(career.id);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                            {career.matchScore}% Fit
                          </span>
                          <span className="truncate text-[11px] text-[var(--cb-text-muted)]">
                            · {career.cluster}
                          </span>
                        </div>
                        <p className="mt-0.5 font-display text-sm font-bold text-[var(--cb-text)]">
                          {career.title}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCareerFromDb(career)}
                        disabled={!isIncluded && selectedCount >= 5}
                        className={`inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                          isIncluded
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'border border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] hover:border-teal-400 disabled:opacity-40'
                        }`}
                      >
                        {isIncluded ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Prescribed
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" /> Add
                          </>
                        )}
                      </button>
                    </div>

                    {isIncluded && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cb-border)] pt-2 text-[11px]">
                        <span className="text-[var(--cb-text-muted)]">
                          {
                            draftReports.find((r) => r.id === career.id)
                              ?.assignedExplorationMicroTasks.length
                          }{' '}
                          micro-tasks assigned
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveEditId(career.id)}
                          className="font-semibold text-teal-700 hover:underline dark:text-teal-300"
                        >
                          {isEditing ? 'Editing now' : 'Customize rationale & tasks →'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Clinical Notes & 2-Week Micro-Tasks Editor */}
        <section className="space-y-5 lg:col-span-7">
          {/* Overall Diagnostic Summary */}
          <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
            <label
              htmlFor="diagnostic-summary-input"
              className="flex items-center gap-2 font-display text-sm font-bold text-[var(--cb-text)]"
            >
              <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-300" />
              Overall Diagnostic Framing (Shown at top of {learner.preferredName}&apos;s Report)
            </label>
            <textarea
              id="diagnostic-summary-input"
              rows={3}
              value={diagnosticSummary}
              onChange={(e) => setDiagnosticSummary(e.target.value)}
              className="mt-2.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 text-xs leading-relaxed text-[var(--cb-text)] outline-none focus:border-teal-500 focus:bg-[var(--cb-surface)]"
            />
          </div>

          {/* Active Prescribed Career Editor */}
          {activeReport ? (
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--cb-border)] pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    2. Customizing Prescription
                  </span>
                  <h2 className="font-display text-xl font-bold text-[var(--cb-text)]">
                    {activeReport.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                    {activeReport.tagline}
                  </p>
                </div>
                <span className="rounded-full border border-emerald-300/60 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                  {activeReport.matchScore}% Fit
                </span>
              </div>

              {/* Custom Fit Rationale */}
              <div className="mt-4">
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  {mentorName}&apos;s Clinical Note: Why This Fits {learner.preferredName}
                </label>
                <textarea
                  rows={3}
                  value={activeReport.clinicalFitRationale}
                  onChange={(e) =>
                    updateReportRationale(activeReport.id, e.target.value)
                  }
                  className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 text-xs leading-relaxed text-[var(--cb-text)] outline-none focus:border-teal-500 focus:bg-[var(--cb-surface)]"
                />
              </div>

              {/* Required Subjects Preview */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--cb-text)]">
                  <BookOpen className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
                  Required High School Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeReport.requiredHighSchoolSubjects.map((s) => (
                    <span
                      key={s.subject}
                      className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--cb-text)]"
                    >
                      {s.subject} ({s.targetGrade})
                    </span>
                  ))}
                </div>
              </div>

              {/* 2-Week Exploration Micro-Tasks */}
              <div className="mt-5 border-t border-[var(--cb-border)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--cb-text)]">
                    Assigned 2-Week Exploration Micro-Tasks (
                    {activeReport.assignedExplorationMicroTasks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      addMicroTaskToReport(activeReport.id, {
                        title: `Watch a 12-min documentary on ${activeReport.title} & log 3 takeaways`,
                        description: `Note one part that excited you, one surprise, and one question for ${mentorName}.`,
                        estimatedMinutes: 20,
                        weekLabel: 'Week 1',
                      })
                    }
                    className="rounded-lg border border-teal-300/70 bg-teal-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200"
                  >
                    + Quick Add Documentary Task
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  {activeReport.assignedExplorationMicroTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                            {task.weekLabel ?? 'Week 1'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--cb-text-muted)]">
                            <Clock className="h-3 w-3" /> {task.estimatedMinutes} min
                          </span>
                        </div>
                        <p className="mt-1 font-bold text-[var(--cb-text)]">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-[var(--cb-text-muted)]">
                          {task.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMicroTask(activeReport.id, task.id)}
                        aria-label="Remove micro-task"
                        className="shrink-0 text-[var(--cb-text-muted)] hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Custom Micro-Task Form */}
                <form
                  onSubmit={handleAddCustomMicroTask}
                  className="mt-4 space-y-2.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5"
                >
                  <p className="text-xs font-bold text-[var(--cb-text)]">
                    Assign New 2-Week Micro-Task
                  </p>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g., Watch a 12-min documentary on UX Design & log 3 takeaways"
                    className="w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none focus:border-teal-500"
                  />
                  <input
                    type="text"
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder={`Brief instructions for ${learner.preferredName}...`}
                    className="w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none focus:border-teal-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={newTaskWeek}
                        onChange={(e) =>
                          setNewTaskWeek(e.target.value as 'Week 1' | 'Week 2')
                        }
                        className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs font-medium text-[var(--cb-text)]"
                      >
                        <option value="Week 1">Week 1</option>
                        <option value="Week 2">Week 2</option>
                      </select>
                      <select
                        value={newTaskMinutes}
                        onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                        className="rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2.5 py-2 text-xs font-medium text-[var(--cb-text)]"
                      >
                        <option value={15}>15 min</option>
                        <option value={20}>20 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <Plus className="h-3.5 w-3.5" /> Assign Micro-Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-8 text-center text-sm text-[var(--cb-text-muted)]">
              Select at least one career from the database on the left to customize its prescription.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
