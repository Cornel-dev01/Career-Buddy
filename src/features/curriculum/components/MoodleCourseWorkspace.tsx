import React, { useEffect, useState } from 'react';
import {
  Video,
  HelpCircle,
  NotebookPen,
  Wrench,
  CheckCircle2,
  Play,
  Pause,
  Clock,
  Sparkles,
  BookOpen,
  Link2,
  Check,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { MODULE_RICH_CONTENT } from '../data/curriculumContent';
import {
  MODULE_TYPE_POINTS,
  useMockStore,
} from '../../../shared/store/mockStore';
import {
  computeRecoveredHearts,
  computeStageUnlocks,
} from '../../../shared/game/progressionEngine';
import { getHeartRegenMs } from '../../../shared/game/aeroOwlPalette';
import { LearningModule, LearningModuleType } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';
import { FocusBreakRechargeCard } from '../../../shared/components/FocusHeartsBadge';

const QUARTERS = [
  { id: 'Q1: Foundation', label: 'Q1: Foundations & Subject Alignment' },
  { id: 'Q2: Exploration', label: 'Q2: Empathy & Hands-On Exploration' },
  { id: 'Q3: Skill Building', label: 'Q3: Practical Skill Building' },
  { id: 'Q4: Portfolio & Readiness', label: 'Q4: Real-World Side Project & Readiness' },
] as const;

const TYPE_META: Record<
  LearningModuleType,
  { label: string; icon: React.ComponentType<{ className?: string }>; pill: string }
> = {
  video: {
    label: 'Video Lesson',
    icon: Video,
    pill: 'bg-cyan-50 text-cyan-700 border-cyan-300/60 dark:bg-cyan-500/15 dark:text-cyan-300',
  },
  quiz: {
    label: 'Self-Check Quiz',
    icon: HelpCircle,
    pill: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-200',
  },
  reflection_log: {
    label: 'Reflection Log',
    icon: NotebookPen,
    pill: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  side_project: {
    label: 'Real-World Side Project',
    icon: Wrench,
    pill: 'bg-amber-50 text-amber-900 border-amber-200',
  },
};

export const MoodleCourseWorkspace: React.FC = () => {
  const {
    ecr,
    rewards,
    role,
    setModuleStatus,
    completeModuleSubmission,
    recordModuleFailure,
    setActiveSection,
    syncHeartRegen,
  } = useMockStore();
  const isDoctor = role === 'doctor';
  const [nowMs, setNowMs] = useState(() => Date.now());
  const regenMs = getHeartRegenMs(ecr.learner.owlAppearance?.species);
  const recovered = computeRecoveredHearts(rewards, nowMs, regenMs);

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
  const modules = ecr.curriculum.growthPlanModules;
  const unlocks = computeStageUnlocks(ecr, rewards, role);

  // Default to first unlocked incomplete module, or first module
  const defaultMod =
    modules.find(
      (m) => unlocks.quarterUnlocks[m.quarter].unlocked && m.status !== 'completed'
    ) ?? modules[0];
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    defaultMod?.id ?? 'mod-m1'
  );

  // Interactive viewer state
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});
  const [quizRetryHint, setQuizRetryHint] = useState<string | null>(null);
  const [reflectionDrafts, setReflectionDrafts] = useState<Record<string, string>>({});
  const [projectLinkDrafts, setProjectLinkDrafts] = useState<Record<string, string>>({});
  const [submissionHint, setSubmissionHint] = useState<string | null>(null);

  const activeModule: LearningModule =
    modules.find((m) => m.id === selectedModuleId) ?? modules[0];
  const heartsBlocked =
    !isDoctor && activeModule.status !== 'completed' && recovered.hearts <= 0;

  // If the currently selected quarter becomes locked (e.g. Doctor -> Learner switch), snap to an unlocked module
  useEffect(() => {
    const gate = unlocks.quarterUnlocks[activeModule.quarter];
    if (gate && !gate.unlocked) {
      const safe =
        modules.find(
          (m) => unlocks.quarterUnlocks[m.quarter]?.unlocked && m.status !== 'completed'
        ) ??
        modules.find((m) => unlocks.quarterUnlocks[m.quarter]?.unlocked) ??
        modules[0];
      if (safe && safe.id !== selectedModuleId) {
        setSelectedModuleId(safe.id);
        setQuizRetryHint(null);
      }
    }
  }, [activeModule.quarter, modules, selectedModuleId, unlocks.quarterUnlocks]);
  const richContent = MODULE_RICH_CONTENT[activeModule.id] ?? {
    studyGuide: [activeModule.description],
  };
  const meta = TYPE_META[activeModule.type];
  const ActiveIcon = meta.icon;

  const handleSelectModule = (id: string) => {
    setSelectedModuleId(id);
    setIsPlayingVideo(false);
    setActiveChapterIdx(0);
    setQuizRetryHint(null);
    setSubmissionHint(null);
  };

  const handleSubmitQuiz = () => {
    const questions = richContent.quizQuestions ?? [];
    if (questions.length === 0) return;
    if (heartsBlocked) return;

    const unansweredCount = questions.filter(
      (q) => quizAnswers[q.id] === undefined
    ).length;
    if (unansweredCount > 0) {
      setQuizRetryHint(
        `Please answer all ${questions.length} questions before submitting (${unansweredCount} left).`
      );
      return;
    }

    const correctCount = questions.filter(
      (q) => quizAnswers[q.id] === q.correctIndex
    ).length;
    const scorePct = Math.round((correctCount / questions.length) * 100);
    if (activeModule.status === 'completed') {
      setQuizSubmitted((prev) => ({ ...prev, [activeModule.id]: true }));
      setQuizRetryHint(
        `Replay practice score: ${correctCount}/${questions.length} (${scorePct}%). Already completed — no Focus Hearts used!`
      );
      return;
    }
    if (scorePct < 50) {
      // Do NOT reveal green answer spoilers or Mentor Note explanations on failed attempts!
      setQuizSubmitted((prev) => ({ ...prev, [activeModule.id]: false }));
      if (!isDoctor) {
        recordModuleFailure(
          activeModule.id,
          `Scored ${scorePct}% on "${activeModule.title}" — review the Study Guide and try again!`,
          Date.now()
        );
        setNowMs(Date.now());
      } else if (activeModule.status === 'not_started') {
        setModuleStatus(activeModule.id, 'in_progress');
      }
      setQuizRetryHint(
        isDoctor
          ? `Doctor preview: ${correctCount}/${questions.length} (${scorePct}%). Learner attempts below 50% rest 1 Focus Heart and hide answer spoilers until passed.`
          : `Take a breath! You scored ${correctCount}/${questions.length} (${scorePct}%). That rested 1 Focus Heart — review the Study Guide below, then adjust your picks and try again!`
      );
      return;
    }
    setQuizSubmitted((prev) => ({ ...prev, [activeModule.id]: true }));
    setQuizRetryHint(null);
    completeModuleSubmission(activeModule.id, { quizScore: scorePct });
  };

  const handleSubmitReflectionOrProject = (e: React.FormEvent) => {
    e.preventDefault();
    const reflection = (
      reflectionDrafts[activeModule.id] ??
      activeModule.submittedReflection ??
      ''
    ).trim();
    const projectUrl = (
      projectLinkDrafts[activeModule.id] ??
      activeModule.submittedProjectUrl ??
      ''
    ).trim();
    if (
      !isDoctor &&
      activeModule.status !== 'completed' &&
      reflection.length < 12 &&
      !(activeModule.type === 'side_project' && projectUrl.length > 0)
    ) {
      setSubmissionHint(
        "Dr Who's-Who tip: share at least one short sentence (12+ characters) in your own words to complete this module!"
      );
      return;
    }
    setSubmissionHint(null);
    completeModuleSubmission(activeModule.id, {
      submittedReflection: reflection || undefined,
      submittedProjectUrl: projectUrl || undefined,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left Sidebar: Moodle Course Outline grouped by Term / Quarter */}
      <aside className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs lg:col-span-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Course Outline (12 Modules)
          </h2>
          <p className="text-[11px] text-slate-500">
            Select any lesson, quiz, reflection, or project
          </p>
        </div>

        <div className="mt-3 space-y-4">
          {QUARTERS.map((q) => {
            const quarterModules = modules.filter((m) => m.quarter === q.id);
            const doneCount = quarterModules.filter(
              (m) => m.status === 'completed'
            ).length;
            const quarterGate = unlocks.quarterUnlocks[q.id];

            return (
              <div key={q.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    {q.label}
                  </p>
                  {quarterGate.unlocked ? (
                    <span className="text-[10px] font-semibold text-slate-400">
                      {doneCount}/{quarterModules.length}
                    </span>
                  ) : (
                    <span
                      title={quarterGate.reason}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500"
                    >
                      <Lock className="h-2.5 w-2.5" /> Locked
                    </span>
                  )}
                </div>

                {!quarterGate.unlocked && (
                  <p className="mb-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 text-[11px] text-slate-500">
                    {quarterGate.reason}
                  </p>
                )}

                <div className="space-y-1">
                  {quarterModules.map((mod) => {
                    const ModIcon = TYPE_META[mod.type].icon;
                    const isSelected = mod.id === activeModule.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        disabled={!quarterGate.unlocked}
                        onClick={() => handleSelectModule(mod.id)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-55 ${
                          isSelected
                            ? 'border-teal-500 bg-teal-50/80 ring-1 ring-teal-500/20'
                            : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {!quarterGate.unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-slate-400" />
                          ) : mod.status === 'completed' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : mod.status === 'in_progress' ? (
                            <span className="mt-0.5 block h-3.5 w-3.5 rounded-full border-2 border-amber-500 bg-amber-100" />
                          ) : (
                            <ModIcon className="h-4 w-4 text-slate-400" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-400">
                            <span>Month {mod.monthNumber}</span>
                            <span className="text-teal-700 dark:text-teal-300">
                              +{MODULE_TYPE_POINTS[mod.type]} XP
                            </span>
                          </div>
                          <p
                            className={`line-clamp-2 text-xs font-semibold ${
                              isSelected ? 'text-teal-950' : 'text-slate-800'
                            }`}
                          >
                            {mod.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Workspace: Interactive Module Viewer */}
      <section className="space-y-5 lg:col-span-8">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          {/* Module Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                  Month {activeModule.monthNumber}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.pill}`}
                >
                  <ActiveIcon className="h-3.5 w-3.5" />
                  {meta.label}
                </span>
                <span className="text-xs font-medium text-teal-700 dark:text-teal-300">
                  {activeModule.careerTag}
                </span>
              </div>

              <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                {activeModule.title}
              </h2>
              <p className="mt-1 text-sm text-slate-600">{activeModule.description}</p>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <PointRewardPill
                  points={MODULE_TYPE_POINTS[activeModule.type]}
                  earned={rewards.rewardedTaskIds.includes(`module:${activeModule.id}`)}
                />
                <StatusBadge status={activeModule.status} size="md" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" /> {activeModule.estimatedMinutes} min · +
                {MODULE_TYPE_POINTS[activeModule.type]} XP
              </span>
            </div>
          </div>

          {/* 1. VIDEO LESSON VIEWER */}
          {activeModule.type === 'video' && (
            <div className="mt-5 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-white">
                <div className="flex aspect-video flex-col justify-between bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-6">
                  <div className="flex items-center justify-between text-xs text-teal-200">
                    <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold">
                      Clinical Studio Lesson · Month {activeModule.monthNumber}
                    </span>
                    <span>{activeModule.estimatedMinutes} min</span>
                  </div>

                  <div className="my-auto flex flex-col items-center text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlayingVideo((p) => !p);
                        if (activeModule.status === 'not_started') {
                          setModuleStatus(activeModule.id, 'in_progress');
                        }
                      }}
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-500 text-white shadow-lg transition hover:scale-105 hover:bg-teal-400"
                      aria-label={isPlayingVideo ? 'Pause lesson' : 'Play lesson'}
                    >
                      {isPlayingVideo ? (
                        <Pause className="h-7 w-7" />
                      ) : (
                        <Play className="ml-0.5 h-7 w-7" />
                      )}
                    </button>
                    <p className="mt-3 font-display text-sm font-semibold text-white">
                      {isPlayingVideo
                        ? `Playing Chapter ${activeChapterIdx + 1}: ${
                            richContent.videoChapters?.[activeChapterIdx] ??
                            activeModule.title
                          }`
                        : 'Click Play to watch this guided mentor walkthrough'}
                    </p>
                  </div>

                  {/* Mock Scrubber */}
                  <div className="space-y-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-teal-400 transition-all duration-300"
                        style={{
                          width: isPlayingVideo
                            ? `${((activeChapterIdx + 1) / Math.max(richContent.videoChapters?.length ?? 1, 1)) * 100}%`
                            : activeModule.status === 'completed'
                            ? '100%'
                            : '18%',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {richContent.videoChapters && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Lesson Chapters
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {richContent.videoChapters.map((ch, idx) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => {
                          setActiveChapterIdx(idx);
                          setIsPlayingVideo(true);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition ${
                          activeChapterIdx === idx && isPlayingVideo
                            ? 'bg-teal-700 font-semibold text-white'
                            : 'bg-white text-slate-700 hover:bg-teal-50'
                        }`}
                      >
                        <span>{ch}</span>
                        <Play className="h-3 w-3 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. INTERACTIVE SELF-CHECK QUIZ */}
          {activeModule.type === 'quiz' && richContent.quizQuestions && (
            <div className="mt-5 space-y-4">
              {heartsBlocked && (
                <FocusBreakRechargeCard
                  nextHeartLabel={recovered.nextHeartLabel}
                  onGoToCheckIn={() => setActiveSection('checkins')}
                  contextHint="You can review the Study Guide below anytime! Graded quiz retries pause calmly until 1 Focus Heart returns (1h per heart) or you check in with Mentor."
                />
              )}

              {richContent.quizQuestions.map((q, qIdx) => {
                const chosen = quizAnswers[q.id];
                const showSpoilers =
                  (quizSubmitted[activeModule.id] && activeModule.status === 'completed') ||
                  activeModule.status === 'completed';

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4 text-xs text-[var(--cb-text)]"
                  >
                    <p className="font-display text-sm font-bold text-[var(--cb-text)]">
                      Q{qIdx + 1}. {q.question}
                    </p>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={heartsBlocked}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-55 ${
                              showSpoilers && isCorrect
                                ? 'border-emerald-400/70 bg-emerald-500/15 font-semibold text-emerald-900 dark:text-emerald-200'
                                : selected
                                ? 'border-teal-500 bg-teal-500/15 font-semibold text-teal-950 dark:border-teal-400 dark:text-teal-100'
                                : 'border-[var(--cb-border)] bg-[var(--cb-surface)] text-[var(--cb-text)] hover:border-teal-400'
                            }`}
                          >
                            <span>{opt}</span>
                            {showSpoilers && isCorrect && (
                              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {showSpoilers && (
                      <p className="mt-2.5 rounded-lg border border-[var(--cb-border)] bg-[var(--cb-surface)] p-2.5 text-[11px] text-[var(--cb-text-muted)]">
                        <strong className="text-teal-800 dark:text-teal-300">Mentor Note:</strong>{' '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              {quizRetryHint && (
                <div className="rounded-xl border border-amber-400/55 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-200">
                  {quizRetryHint}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {activeModule.quizScore !== undefined && (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    Last Score: {activeModule.quizScore}%
                  </span>
                )}
                <button
                  type="button"
                  disabled={heartsBlocked}
                  onClick={handleSubmitQuiz}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Submit Self-Check Quiz
                </button>
              </div>
            </div>
          )}

          {/* 3. REFLECTION LOG OR SIDE PROJECT SUBMISSION */}
          {(activeModule.type === 'reflection_log' ||
            activeModule.type === 'side_project') && (
            <form
              onSubmit={handleSubmitReflectionOrProject}
              className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="font-display text-sm font-bold text-slate-900">
                {activeModule.type === 'side_project'
                  ? 'Submit Your Project Link & Build Notes'
                  : 'Guided Reflection Journal'}
              </p>
              {richContent.reflectionPrompt && (
                <p className="text-xs text-slate-600">{richContent.reflectionPrompt}</p>
              )}

              {activeModule.type === 'side_project' && (
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Link2 className="h-3.5 w-3.5 text-teal-700" />
                    Project / Prototype Link (Figma, Tinkercad, Google Drive, GitHub)
                  </label>
                  <input
                    type="url"
                    value={
                      projectLinkDrafts[activeModule.id] ??
                      activeModule.submittedProjectUrl ??
                      ''
                    }
                    onChange={(e) =>
                      setProjectLinkDrafts((prev) => ({
                        ...prev,
                        [activeModule.id]: e.target.value,
                      }))
                    }
                    placeholder="https://www.figma.com/file/..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-500"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-700">
                  {activeModule.type === 'side_project'
                    ? 'What you tested & learned'
                    : 'Your Reflection'}
                </label>
                <textarea
                  rows={3}
                  value={
                    reflectionDrafts[activeModule.id] ??
                    activeModule.submittedReflection ??
                    ''
                  }
                  onChange={(e) => {
                    setReflectionDrafts((prev) => ({
                      ...prev,
                      [activeModule.id]: e.target.value,
                    }));
                    if (submissionHint) setSubmissionHint(null);
                  }}
                  placeholder="Write a few honest thoughts here..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-teal-500"
                />
                {submissionHint && (
                  <p className="mt-2 rounded-xl border border-amber-400/55 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                    {submissionHint}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {activeModule.status === 'completed'
                    ? 'Update Submission'
                    : 'Submit & Complete Module'}
                </button>
              </div>
            </form>
          )}

          {/* Study Guide Box (Available for every module) */}
          <div className="mt-5 rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-teal-950">
              <BookOpen className="h-4 w-4 text-teal-700" />
              Study Guide &amp; Key Takeaways
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-teal-900">
              {richContent.studyGuide.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          {/* Direct Completion Toggle Footer (Doctor override only; learners complete via real module check) */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              {isDoctor
                ? 'Doctor override enabled: you may manually adjust module completion.'
                : 'Complete the activity above to earn XP and update your Roadmap.'}
            </span>

            <div className="flex items-center gap-2">
              {activeModule.status === 'completed' ? (
                isDoctor ? (
                  <button
                    type="button"
                    onClick={() => setModuleStatus(activeModule.id, 'in_progress')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen Module
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Completed
                  </span>
                )
              ) : isDoctor ? (
                <button
                  type="button"
                  onClick={() => setModuleStatus(activeModule.id, 'completed')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark as Completed (+{MODULE_TYPE_POINTS[activeModule.type]} XP)
                </button>
              ) : activeModule.type === 'video' ? (
                <button
                  type="button"
                  onClick={() => completeModuleSubmission(activeModule.id, {})}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finish Video Lesson (+{MODULE_TYPE_POINTS[activeModule.type]} XP)
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
