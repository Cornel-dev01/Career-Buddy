import React, { useState } from 'react';
import {
  Lock,
  ShieldAlert,
  Stethoscope,
  Trash2,
  PlusCircle,
  BookOpen,
  HeartPulse,
  Stars,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useMockStore } from '../../../shared/store/mockStore';
import { PrivateClinicalNote } from '../../../shared/types/ecr';
import { A2A_AGENT_CARDS } from '../../../shared/a2a';
import { EmotionalGauge } from './EmotionalGauge';

const RISK_STYLES: Record<PrivateClinicalNote['riskTag'], string> = {
  low: 'border-emerald-300/70 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200',
  watch:
    'border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200',
  moderate:
    'border-rose-300/70 bg-rose-50 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200',
};

export const DoctorEcrPatientView: React.FC = () => {
  const {
    ecr,
    mentorProfile,
    aiDoctorSyncing,
    syncDiscoveryWithAiDoctor,
    addDiscoveryClinicalNote,
    deleteDiscoveryClinicalNote,
  } = useMockStore();
  const { learner, discovery } = ecr;
  const { intake, emotionalMapping, privateClinicalNotes } = discovery;
  const evidenceLedger = ecr.evidenceLedger ?? [];
  const a2aTasks = ecr.a2aTaskHistory ?? [];
  const mentorDisplayName = mentorProfile?.name || learner.mentorName;
  const [showA2APanel, setShowA2APanel] = useState(false);

  const [category, setCategory] =
    useState<PrivateClinicalNote['category']>('Discovery Intake');
  const [riskTag, setRiskTag] = useState<PrivateClinicalNote['riskTag']>('low');
  const [noteContent, setNoteContent] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    addDiscoveryClinicalNote({
      category,
      riskTag,
      content: noteContent,
    });
    setNoteContent('');
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Clinical Electronic Career Record (ECR) Header */}
      <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--cb-border)] pb-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-700 font-display text-base font-bold text-white shadow-xs sm:h-14 sm:w-14 sm:text-lg">
              {learner.avatarInitials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-300/60 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                  <Stethoscope className="h-3.5 w-3.5" />
                  Electronic Career Record (ECR)
                </span>
                <span className="rounded-full bg-[var(--cb-surface-alt)] px-2.5 py-0.5 text-xs font-semibold text-[var(--cb-text-muted)]">
                  {learner.ecrCode}
                </span>
                {emotionalMapping.selectedMood && (
                  <span className="rounded-full border border-emerald-300/60 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                    Mood: {emotionalMapping.selectedMood}
                  </span>
                )}
              </div>
              <h1 className="mt-1.5 font-display text-xl font-bold text-[var(--cb-text)] sm:text-2xl">
                {learner.name}{' '}
                <span className="text-sm font-medium text-[var(--cb-text-muted)] sm:text-base">
                  · Age {learner.age} · {learner.grade}
                </span>
              </h1>
              <p className="text-xs text-[var(--cb-text-muted)]">
                {learner.school}
                {intake.intakeCompletedDate
                  ? ` · Intake Logged: ${intake.intakeCompletedDate}`
                  : ''}
                {emotionalMapping.lastUpdated
                  ? ` · Last Check-in: ${emotionalMapping.lastUpdated}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowA2APanel((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--cb-text)] transition hover:border-teal-400"
            >
              <Stars className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              AI Handoff Logs ({a2aTasks.length})
            </button>
            <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-300/60 bg-teal-50/70 px-3 py-2 text-xs font-semibold text-teal-900 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
              <Lock className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
              Mentor: {mentorDisplayName}
            </span>
          </div>
        </div>

        {showA2APanel && (
          <div className="mt-5 rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-[var(--cb-text)]">
                  AI Career Doctor · A2A Multi-Agent Oversight (Mentor-Only)
                </p>
                <p className="text-[11px] text-[var(--cb-text-muted)]">
                  Registered Agent Cards: {Object.keys(A2A_AGENT_CARDS).length} · Verbatim Student Evidence Entries: {evidenceLedger.length}
                </p>
              </div>
              <button
                type="button"
                disabled={aiDoctorSyncing}
                onClick={() => void syncDiscoveryWithAiDoctor()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                {aiDoctorSyncing ? 'Running A2A...' : 'Re-run A2A Synthesis'}
              </button>
            </div>

            {a2aTasks.length === 0 ? (
              <p className="mt-3 text-[var(--cb-text-muted)]">
                No A2A tasks recorded yet for this learner. Tasks appear automatically as the student submits Zone 1–4 reflections or when you click Re-run A2A Synthesis.
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {a2aTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--cb-text)]">
                        {A2A_AGENT_CARDS[task.agentId]?.name ?? task.agentId}
                      </span>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                        {task.transportMode === 'http_backend'
                          ? 'Live Backend A2A'
                          : 'Local A2A'}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--cb-text-muted)]">{task.summary}</p>
                    {task.delegatedTasks && task.delegatedTasks.length > 0 && (
                      <p className="mt-1 text-[10px] text-[var(--cb-text-muted)]">
                        Delegated: {task.delegatedTasks.map((d) => d.agentId).join(' + ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {evidenceLedger.length > 0 && (
              <div className="mt-3 border-t border-[var(--cb-border)] pt-3">
                <p className="font-bold text-[var(--cb-text)]">
                  Latest Verbatim Student Evidence (Untampered Raw Voice)
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--cb-text-muted)]">
                  {evidenceLedger.slice(0, 4).map((ev) => (
                    <li key={ev.id}>
                      <strong className="text-[var(--cb-text)]">
                        [{ev.stageId}] {ev.promptLabel}:
                      </strong>{' '}
                      &ldquo;{ev.rawText}&rdquo;
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Anxiety / Confidence / Clarity Gauges */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <EmotionalGauge
            label="Career Anxiety"
            value={emotionalMapping.anxietyLevel}
            tone="amber"
            caption={
              emotionalMapping.anxietyLevel >= 7
                ? 'Elevated — pace decisions gently'
                : 'Moderate — monitor exam weeks'
            }
          />
          <EmotionalGauge
            label="Self-Confidence"
            value={emotionalMapping.confidenceLevel}
            tone="emerald"
            caption="Baseline resilience indicator"
          />
          <EmotionalGauge
            label="Direction Clarity"
            value={emotionalMapping.clarityLevel}
            tone="teal"
            caption="Subject lock-in readiness"
          />
        </div>
      </section>

      {/* Main Split: Intake Readout (Left) + Private Clinical Notes Sidebar (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Structured Intake Answers */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          {/* Subject Affinities & Far-Fetched Dream */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-teal-700 dark:text-teal-300" />
              <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
                Discovery Intake Answers
              </h2>
            </div>

            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-300/60 bg-emerald-50/40 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <p className="font-bold uppercase tracking-wide text-emerald-900 dark:text-emerald-200">
                  Loved Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {intake.favoriteSubjects.length > 0 ? (
                    intake.favoriteSubjects.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-emerald-200 bg-[var(--cb-surface)] px-2.5 py-0.5 font-medium text-emerald-900 dark:border-emerald-500/35 dark:text-emerald-200"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--cb-text-muted)]">Not logged yet</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-amber-300/60 bg-amber-50/40 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="font-bold uppercase tracking-wide text-amber-900 dark:text-amber-200">
                  Draining / Disliked Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {intake.challengingSubjects.length > 0 ? (
                    intake.challengingSubjects.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-amber-200 bg-[var(--cb-surface)] px-2.5 py-0.5 font-medium text-amber-900 dark:border-amber-500/35 dark:text-amber-200"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--cb-text-muted)]">Not logged yet</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <p className="font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                  Hobbies &amp; Curiosity Markers
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {intake.hobbies.length > 0 ? (
                    intake.hobbies.map((h) => (
                      <span
                        key={h}
                        className="rounded-full border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-1 font-medium text-[var(--cb-text)]"
                      >
                        {h}
                      </span>
                    ))
                  ) : (
                    <span className="text-[var(--cb-text-muted)]">Not logged yet</span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-teal-300/60 bg-teal-50/50 p-3.5 dark:border-teal-500/30 dark:bg-teal-500/10">
                <p className="flex items-center gap-1.5 font-bold text-teal-950 dark:text-teal-200">
                  <Stars className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
                  &ldquo;Far-Fetched Dreams&rdquo; Response
                </p>
                <p className="mt-1 leading-relaxed text-teal-900 dark:text-teal-100">
                  {intake.farFetchedDreams || 'Student has not shared a dream response yet.'}
                </p>
              </div>

              <div>
                <p className="font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                  Preferred Work Style
                </p>
                <p className="mt-1 text-[var(--cb-text)]">
                  {intake.preferredWorkStyle || 'Not logged yet.'}
                </p>
              </div>
            </div>
          </section>

          {/* Emotional Fears, Hopes & Role Models */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-teal-700 dark:text-teal-300" />
              <h2 className="font-display text-base font-bold text-[var(--cb-text)]">
                Emotional Mapping &amp; Role Models
              </h2>
            </div>

            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Reported Fears
                </p>
                {emotionalMapping.recordedFears.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--cb-text)]">
                    {emotionalMapping.recordedFears.map((f, i) => (
                      <li key={`${f}-${i}`}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[var(--cb-text-muted)]">None recorded yet.</p>
                )}
              </div>

              <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Reported Hopes
                </p>
                {emotionalMapping.recordedHopes.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--cb-text)]">
                    {emotionalMapping.recordedHopes.map((h, i) => (
                      <li key={`${h}-${i}`}>{h}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[var(--cb-text-muted)]">None recorded yet.</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                <UserCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" />
                Role Models
              </p>
              {intake.roleModels.length > 0 ? (
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {intake.roleModels.map((rm) => (
                    <div
                      key={rm.name}
                      className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3 text-xs"
                    >
                      <p className="font-bold text-[var(--cb-text)]">{rm.name}</p>
                      <p className="text-[11px] font-medium text-teal-700 dark:text-teal-300">
                        {rm.field}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--cb-text-muted)]">
                        {rm.whyAdmired}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--cb-text-muted)]">
                  No role models listed yet.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right: Private Clinical Notes Sidebar (Strictly Hidden in Learner View) */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="rounded-2xl border border-teal-300/60 bg-teal-50/40 p-5 shadow-2xs lg:sticky lg:top-24 dark:border-teal-500/35 dark:bg-teal-500/10">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-[var(--cb-text)]">
                    Private Clinical Notes
                  </h2>
                  <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300">
                    Strictly hidden in Learner View
                  </p>
                </div>
              </div>
            </div>

            {/* Add Confidential Note Form */}
            <form
              onSubmit={handleSaveNote}
              className="mt-4 space-y-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3.5"
            >
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as PrivateClinicalNote['category'])
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                  >
                    <option value="Discovery Intake">Discovery Intake</option>
                    <option value="Emotional Safety">Emotional Safety</option>
                    <option value="Subject Strategy">Subject Strategy</option>
                    <option value="Parent Alignment">Parent Alignment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                    Risk Flag
                  </label>
                  <select
                    value={riskTag}
                    onChange={(e) =>
                      setRiskTag(e.target.value as PrivateClinicalNote['riskTag'])
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                  >
                    <option value="low">Low</option>
                    <option value="watch">Watch</option>
                    <option value="moderate">Moderate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--cb-text-muted)]">
                  Confidential Observation
                </label>
                <textarea
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Record clinical insights, emotional patterns, or subject guidance strategy..."
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2.5 text-xs text-[var(--cb-text)] placeholder:text-[var(--cb-text-muted)] outline-none focus:border-teal-500 focus:bg-[var(--cb-surface)]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                {savedFlash ? 'Saved to ECR!' : 'Save Confidential Note'}
              </button>
            </form>

            {/* Saved Notes Feed */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-teal-900 dark:text-teal-200">
                <span>Session Log ({privateClinicalNotes.length})</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldAlert className="h-3 w-3" /> Confidential
                </span>
              </div>

              {privateClinicalNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-3 text-xs shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                        {note.category}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          RISK_STYLES[note.riskTag]
                        }`}
                      >
                        {note.riskTag}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDiscoveryClinicalNote(note.id)}
                      aria-label="Delete clinical note"
                      className="text-[var(--cb-text-muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 leading-relaxed text-[var(--cb-text)]">
                    {note.content}
                  </p>
                  <p className="mt-2 text-[10px] text-[var(--cb-text-muted)]">
                    {note.author} · {note.createdAt}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
