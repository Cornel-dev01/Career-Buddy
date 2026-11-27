import React, { useState } from 'react';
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
  const { ecr, publishDiagnosis } = useMockStore();
  const { diagnosis, discovery, learner } = ecr;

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
      <section className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
                <Stethoscope className="h-3.5 w-3.5" />
                Doctor Workspace · /doctor/diagnosis
              </span>
              <StatusBadge status={diagnosis.status} />
              {diagnosis.publishedToLearner && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Published {diagnosis.publishedAt}
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Prescribe Career Paths for {learner.name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Review Alex&apos;s Discovery baseline, select 3–5 career possibilities from the curated database, customize why each fits, and prescribe 2-week Exploration Micro-Tasks.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <button
              type="button"
              onClick={handlePublish}
              disabled={draftReports.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Publish Diagnosis to Learner</span>
            </button>
            <span className="text-[11px] text-slate-500">
              Syncs immediately to Alex&apos;s `/diagnosis` cards &amp; localStorage
            </span>
          </div>
        </div>

        {publishedToast && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            <Check className="h-4 w-4 text-emerald-700" />
            <span>
              Diagnosis published! Switch to Learner View (`/diagnosis`) to test Alex&apos;s interactive Career Possibility cards.
            </span>
          </div>
        )}
      </section>

      {/* Alex Discovery Profile Snapshot */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-teal-700" />
            <h2 className="font-display text-sm font-bold text-slate-900">
              Alex&apos;s Discovery Profile Snapshot
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
              Anxiety {discovery.emotionalMapping.anxietyLevel}/10
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
              Confidence {discovery.emotionalMapping.confidenceLevel}/10
            </span>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800">
              Mood: {discovery.emotionalMapping.selectedMood}
            </span>
          </div>
        </div>

        <div className="mt-3 grid gap-3 text-xs md:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="font-bold text-slate-700">Loved Subjects</p>
            <p className="mt-1 text-slate-600">
              {discovery.intake.favoriteSubjects.join(' · ')}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="font-bold text-slate-700">Hobbies &amp; Energy</p>
            <p className="mt-1 text-slate-600">
              {discovery.intake.hobbies.slice(0, 3).join(' · ')}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50/60 p-3">
            <p className="font-bold text-indigo-950">Far-Fetched Dream</p>
            <p className="mt-1 line-clamp-2 text-indigo-900">
              {discovery.intake.farFetchedDreams}
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Curated Career Database (Left) + Clinical Fit & 2-Week Micro-Tasks Editor (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Curated Database Selector */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                1. Curated Career Database
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  isOptimalCount
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {selectedCount}/5 Selected (Aim 3–5)
              </span>
            </div>

            {!isOptimalCount && (
              <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Clinical guideline: prescribe 3–5 possibilities so Alex avoids premature lock-in without overwhelm.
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
                        ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/15'
                        : isIncluded
                        ? 'border-teal-300 bg-teal-50/30'
                        : 'border-slate-200 bg-slate-50/50'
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
                          <span className="text-[11px] font-bold text-indigo-700">
                            {career.matchScore}% Fit
                          </span>
                          <span className="truncate text-[11px] text-slate-500">
                            · {career.cluster}
                          </span>
                        </div>
                        <p className="mt-0.5 font-display text-sm font-bold text-slate-900">
                          {career.title}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleCareerFromDb(career)}
                        disabled={!isIncluded && selectedCount >= 5}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                          isIncluded
                            ? 'bg-teal-700 text-white hover:bg-teal-800'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 disabled:opacity-40'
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
                      <div className="mt-2 flex items-center justify-between border-t border-slate-200/60 pt-2 text-[11px]">
                        <span className="text-slate-500">
                          {
                            draftReports.find((r) => r.id === career.id)
                              ?.assignedExplorationMicroTasks.length
                          }{' '}
                          micro-tasks assigned
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveEditId(career.id)}
                          className="font-semibold text-indigo-700 hover:underline"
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <label
              htmlFor="diagnostic-summary-input"
              className="flex items-center gap-2 font-display text-sm font-bold text-slate-900"
            >
              <Sparkles className="h-4 w-4 text-indigo-700" />
              Overall Diagnostic Framing (Shown at top of Alex&apos;s Report)
            </label>
            <textarea
              id="diagnostic-summary-input"
              rows={3}
              value={diagnosticSummary}
              onChange={(e) => setDiagnosticSummary(e.target.value)}
              className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {/* Active Prescribed Career Editor */}
          {activeReport ? (
            <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    2. Customizing Prescription
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {activeReport.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">{activeReport.tagline}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  {activeReport.matchScore}% Fit
                </span>
              </div>

              {/* Custom Fit Rationale */}
              <div className="mt-4">
                <label className="block text-xs font-bold text-slate-800">
                  Dr. Sarah&apos;s Clinical Note: Why This Fits Alex
                </label>
                <textarea
                  rows={3}
                  value={activeReport.clinicalFitRationale}
                  onChange={(e) =>
                    updateReportRationale(activeReport.id, e.target.value)
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              {/* Required Subjects Preview */}
              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                  Required High School Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeReport.requiredHighSchoolSubjects.map((s) => (
                    <span
                      key={s.subject}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {s.subject} ({s.targetGrade})
                    </span>
                  ))}
                </div>
              </div>

              {/* 2-Week Exploration Micro-Tasks */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Assigned 2-Week Exploration Micro-Tasks (
                    {activeReport.assignedExplorationMicroTasks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      addMicroTaskToReport(activeReport.id, {
                        title: `Watch a 12-min documentary on ${activeReport.title} & log 3 takeaways`,
                        description:
                          'Note one part that excited you, one surprise, and one question for Dr. Sarah.',
                        estimatedMinutes: 20,
                        weekLabel: 'Week 1',
                      })
                    }
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100"
                  >
                    + Quick Add Documentary Task
                  </button>
                </div>

                <div className="mt-3 space-y-2">
                  {activeReport.assignedExplorationMicroTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                            {task.weekLabel ?? 'Week 1'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="h-3 w-3" /> {task.estimatedMinutes} min
                          </span>
                        </div>
                        <p className="mt-1 font-bold text-slate-900">{task.title}</p>
                        <p className="mt-0.5 text-slate-600">{task.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMicroTask(activeReport.id, task.id)}
                        aria-label="Remove micro-task"
                        className="shrink-0 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Custom Micro-Task Form */}
                <form
                  onSubmit={handleAddCustomMicroTask}
                  className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5"
                >
                  <p className="text-xs font-bold text-slate-800">
                    Assign New 2-Week Micro-Task
                  </p>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="e.g., Watch a 12-min documentary on UX Design & log 3 takeaways"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    placeholder="Brief instructions for Alex..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={newTaskWeek}
                        onChange={(e) =>
                          setNewTaskWeek(e.target.value as 'Week 1' | 'Week 2')
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="Week 1">Week 1</option>
                        <option value="Week 2">Week 2</option>
                      </select>
                      <select
                        value={newTaskMinutes}
                        onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value={15}>15 min</option>
                        <option value={20}>20 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                    >
                      <Plus className="h-3.5 w-3.5" /> Assign Micro-Task
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Select at least one career from the database on the left to customize its prescription.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
