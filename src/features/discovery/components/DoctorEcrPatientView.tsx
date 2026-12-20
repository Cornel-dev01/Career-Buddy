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
  low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  watch: 'bg-amber-100 text-amber-900 border-amber-200',
  moderate: 'bg-rose-100 text-rose-900 border-rose-200',
};

export const DoctorEcrPatientView: React.FC = () => {
  const {
    ecr,
    aiDoctorSyncing,
    syncDiscoveryWithAiDoctor,
    addDiscoveryClinicalNote,
    deleteDiscoveryClinicalNote,
  } = useMockStore();
  const { learner, discovery } = ecr;
  const { intake, emotionalMapping, privateClinicalNotes } = discovery;
  const evidenceLedger = ecr.evidenceLedger ?? [];
  const a2aTasks = ecr.a2aTaskHistory ?? [];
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
      <section className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-700 font-display text-lg font-bold text-white shadow-xs">
              {learner.avatarInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  <Stethoscope className="h-3.5 w-3.5" />
                  Electronic Career Record (ECR)
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  {learner.ecrCode}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Mood: {emotionalMapping.selectedMood}
                </span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                {learner.name}{' '}
                <span className="text-base font-medium text-slate-500">
                  · Age {learner.age} · {learner.grade}
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                {learner.school} · Intake Logged: {intake.intakeCompletedDate} · Last
                Emotional Check-in: {emotionalMapping.lastUpdated}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowA2APanel((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50"
            >
              <Stars className="h-3.5 w-3.5 text-indigo-600" />
              A2A Specialist Handoffs ({a2aTasks.length})
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-semibold text-indigo-900">
              <Lock className="h-3.5 w-3.5 text-indigo-700" />
              Clinician View: {learner.mentorName}
            </span>
          </div>
        </div>

        {showA2APanel && (
          <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-sm font-bold text-indigo-950">
                  AI Career Doctor · A2A Multi-Agent Oversight (Doctor-Only)
                </p>
                <p className="text-[11px] text-indigo-800 dark:text-indigo-200">
                  Registered Agent Cards: {Object.keys(A2A_AGENT_CARDS).length} · Verbatim Student Evidence Entries: {evidenceLedger.length}
                </p>
              </div>
              <button
                type="button"
                disabled={aiDoctorSyncing}
                onClick={() => void syncDiscoveryWithAiDoctor()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50"
              >
                {aiDoctorSyncing ? 'Running A2A...' : 'Re-run A2A Synthesis'}
              </button>
            </div>

            {a2aTasks.length === 0 ? (
              <p className="mt-3 text-slate-600">
                No A2A tasks recorded yet for this learner. Tasks appear automatically as the student submits independent Zone 1–4 reflections or when you click Re-run A2A Synthesis.
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {a2aTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-indigo-200/80 bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-indigo-900">
                        {A2A_AGENT_CARDS[task.agentId]?.name ?? task.agentId}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {task.transportMode === 'http_backend'
                          ? 'Live Backend A2A'
                          : 'Local Dummy A2A'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{task.summary}</p>
                    {task.delegatedTasks && task.delegatedTasks.length > 0 && (
                      <p className="mt-1 text-[10px] text-slate-500">
                        Delegated: {task.delegatedTasks.map((d) => d.agentId).join(' + ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {evidenceLedger.length > 0 && (
              <div className="mt-3 border-t border-indigo-200/70 pt-3">
                <p className="font-bold text-indigo-950">
                  Latest Verbatim Student Evidence (Untampered Raw Voice)
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-700">
                  {evidenceLedger.slice(0, 4).map((ev) => (
                    <li key={ev.id}>
                      <strong>[{ev.stageId}] {ev.promptLabel}:</strong> &ldquo;{ev.rawText}&rdquo;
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
            tone="indigo"
            caption="Subject lock-in readiness"
          />
        </div>
      </section>

      {/* Main Split: Intake Readout (Left 8 cols) + Private Clinical Notes Sidebar (Right 4 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Structured Intake Answers */}
        <div className="space-y-5 lg:col-span-7 xl:col-span-8">
          {/* Subject Affinities & Far-Fetched Dream */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-700" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Discovery Intake Answers
              </h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                <p className="font-bold uppercase tracking-wide text-emerald-900">
                  Loved Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {intake.favoriteSubjects.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-white px-2.5 py-0.5 font-medium text-emerald-900 ring-1 ring-emerald-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5">
                <p className="font-bold uppercase tracking-wide text-amber-900">
                  Draining / Disliked Subjects
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {intake.challengingSubjects.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-white px-2.5 py-0.5 font-medium text-amber-900 ring-1 ring-amber-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <p className="font-bold uppercase tracking-wide text-slate-400">
                  Hobbies &amp; Curiosity Markers
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {intake.hobbies.map((h) => (
                    <span
                      key={h}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-indigo-950">
                  <Stars className="h-3.5 w-3.5 text-indigo-700" />
                  &ldquo;Far-Fetched Dreams&rdquo; Response
                </p>
                <p className="mt-1 leading-relaxed text-indigo-900">
                  {intake.farFetchedDreams}
                </p>
              </div>

              <div>
                <p className="font-bold uppercase tracking-wide text-slate-400">
                  Preferred Work Style
                </p>
                <p className="mt-1 text-slate-700">{intake.preferredWorkStyle}</p>
              </div>
            </div>
          </section>

          {/* Emotional Fears, Hopes & Role Models */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-teal-700" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Emotional Mapping &amp; Role Models
              </h2>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Reported Fears
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-700">
                  {emotionalMapping.recordedFears.map((f, i) => (
                    <li key={`${f}-${i}`}>{f}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Reported Hopes
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-700">
                  {emotionalMapping.recordedHopes.map((h, i) => (
                    <li key={`${h}-${i}`}>{h}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
                <UserCheck className="h-3.5 w-3.5 text-indigo-700" />
                Role Models
              </p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {intake.roleModels.map((rm) => (
                  <div
                    key={rm.name}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
                  >
                    <p className="font-bold text-slate-900">{rm.name}</p>
                    <p className="text-[11px] font-medium text-indigo-700">{rm.field}</p>
                    <p className="mt-1 text-[11px] text-slate-600">{rm.whyAdmired}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right: Private Clinical Notes Sidebar (Strictly Hidden in Learner View) */}
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-[110px] rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-700 text-white">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-indigo-950">
                    Private Clinical Notes
                  </h2>
                  <p className="text-[11px] font-medium text-indigo-700">
                    Strictly hidden in Learner View
                  </p>
                </div>
              </div>
            </div>

            {/* Add Confidential Note Form */}
            <form onSubmit={handleSaveNote} className="mt-4 space-y-3 rounded-xl border border-indigo-200/80 bg-white p-3.5">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as PrivateClinicalNote['category'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="Discovery Intake">Discovery Intake</option>
                    <option value="Emotional Safety">Emotional Safety</option>
                    <option value="Subject Strategy">Subject Strategy</option>
                    <option value="Parent Alignment">Parent Alignment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Risk Flag
                  </label>
                  <select
                    value={riskTag}
                    onChange={(e) =>
                      setRiskTag(e.target.value as PrivateClinicalNote['riskTag'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-indigo-500"
                  >
                    <option value="low">Low</option>
                    <option value="watch">Watch</option>
                    <option value="moderate">Moderate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Confidential Observation
                </label>
                <textarea
                  rows={3}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Record clinical insights, emotional patterns, or Grade 11 guidance strategy..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                {savedFlash ? 'Saved to ECR!' : 'Save Confidential Note'}
              </button>
            </form>

            {/* Saved Notes Feed */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                <span>Session Log ({privateClinicalNotes.length})</span>
                <span className="inline-flex items-center gap-1">
                  <ShieldAlert className="h-3 w-3" /> Confidential
                </span>
              </div>

              {privateClinicalNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border border-indigo-100 bg-white p-3 text-xs shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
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
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-2 leading-relaxed text-slate-700">{note.content}</p>
                  <p className="mt-2 text-[10px] text-slate-400">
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
