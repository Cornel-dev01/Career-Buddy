import React, { useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckSquare,
  Clock,
  Coins,
  Compass,
  Feather,
  Flame,
  GitBranch,
  HeartPulse,
  MapPin,
  Plus,
  ScrollText,
  Sparkles,
  Square,
  Trash2,
  Video,
  Wand2,
} from 'lucide-react';
import { CURATED_CAREER_DATABASE } from '../../../shared/data/careerDatabase';
import {
  BOOKING_POINTS,
  CONSULTATION_ACTION_POINTS,
  PULSE_CHECK_POINTS,
  getLevelProgress,
  useMockStore,
} from '../../../shared/store/mockStore';
import { computeStageUnlocks } from '../../../shared/game/progressionEngine';
import type { StoryPacingId } from '../../../shared/types/ecr';
import { StatusBadge } from '../../../shared/components/StatusBadge';
import { PointRewardPill } from '../../../shared/components/PointRewardPill';

type CheckinTab = 'pulse' | 'steer' | 'log';

const BOOKING_SLOTS = [
  { date: '2026-12-03', time: '15:30 – 16:00', label: 'Thu, Dec 3 · 15:30' },
  { date: '2026-12-05', time: '10:00 – 10:30', label: 'Sat, Dec 5 · 10:00' },
  { date: '2026-12-10', time: '15:30 – 16:00', label: 'Thu, Dec 10 · 15:30' },
  { date: '2026-12-15', time: '16:00 – 16:30', label: 'Tue, Dec 15 · 16:00' },
];

const PULSE_MOODS = [
  'Grounded',
  'Quietly Hopeful',
  'Curious',
  'Stressed',
  'Overwhelmed',
];

const PACING_OPTIONS: {
  id: StoryPacingId;
  label: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'calm',
    label: 'Calm Pace',
    tagline: 'One cozy quest at a time — zero rush.',
    icon: Feather,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    tagline: 'Steady weekly exploration & reflection.',
    icon: Compass,
  },
  {
    id: 'explorer_boost',
    label: 'Explorer Boost',
    tagline: 'Try extra mini-quests & remix freely!',
    icon: Flame,
  },
];

export const LearnerCheckinsHub: React.FC = () => {
  const {
    ecr,
    rewards,
    role,
    aiDoctorSyncing,
    bookNextCheckin,
    submitPulseCheck,
    toggleConsultationActionItem,
    steerLearnerStory,
    addLearnerSideQuest,
    toggleLearnerSideQuest,
    deleteLearnerSideQuest,
  } = useMockStore();
  const { checkins, curriculum, diagnosis, learner } = ecr;
  const unlocks = computeStageUnlocks(ecr, rewards, role);
  const levelInfo = getLevelProgress(rewards.totalPoints);

  const [activeTab, setActiveTab] = useState<CheckinTab>('pulse');

  // Booking widget state
  const [selectedDate, setSelectedDate] = useState(
    checkins.nextScheduledSession.date
  );
  const [selectedTime, setSelectedTime] = useState(
    checkins.nextScheduledSession.time
  );
  const [mode, setMode] = useState<'Video Clinic' | 'In-Person Lab'>(
    checkins.nextScheduledSession.mode
  );
  const [agendaFocus, setAgendaFocus] = useState(
    checkins.nextScheduledSession.agendaFocus
  );
  const [bookingSaved, setBookingSaved] = useState(false);

  // Pulse check state
  const [pulseMood, setPulseMood] = useState(checkins.latestPulseCheck.moodLabel);
  const [pulseAnxiety, setPulseAnxiety] = useState(
    checkins.latestPulseCheck.anxiety
  );
  const [pulseConfidence, setPulseConfidence] = useState(
    checkins.latestPulseCheck.confidence
  );
  const [pulseNote, setPulseNote] = useState(checkins.latestPulseCheck.note);
  const [pulseSaved, setPulseSaved] = useState(false);

  // Player-Driven "Steer My Story" state
  const [pacing, setPacing] = useState<StoryPacingId>(
    checkins.pacingPreference ?? 'balanced'
  );
  const [pivotCareerId, setPivotCareerId] = useState('');
  const [addAsSecondary, setAddAsSecondary] = useState(true);
  const [swapModuleId, setSwapModuleId] = useState('');
  const [replacementTitle, setReplacementTitle] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterReason, setChapterReason] = useState('');
  const [storySaved, setStorySaved] = useState(false);

  // Personal Side Quests state
  const [newSideQuest, setNewSideQuest] = useState('');

  const activePaths = diagnosis.reports.filter((r) => r.isSelectedPath);
  const sideQuests = checkins.learnerSideQuests ?? [];
  const unfinishedModules = curriculum.growthPlanModules.filter(
    (m) => m.status !== 'completed'
  );

  const handleBookSession = (e: React.FormEvent) => {
    e.preventDefault();
    bookNextCheckin({
      date: selectedDate,
      time: selectedTime,
      mode,
      agendaFocus,
    });
    setBookingSaved(true);
    window.setTimeout(() => setBookingSaved(false), 2500);
  };

  const handlePulseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPulseCheck({
      moodLabel: pulseMood,
      anxiety: pulseAnxiety,
      confidence: pulseConfidence,
      note: pulseNote,
    });
    setPulseSaved(true);
    window.setTimeout(() => setPulseSaved(false), 2500);
  };

  const handleSteerStorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    steerLearnerStory({
      title: chapterTitle,
      reason: chapterReason,
      pacingPreference: pacing,
      pivotCareerId: pivotCareerId || undefined,
      addAsSecondary,
      swapModuleId:
        unlocks.roadmapEvolutionUnlocked && swapModuleId ? swapModuleId : undefined,
      replacementTitle:
        unlocks.roadmapEvolutionUnlocked && swapModuleId && replacementTitle.trim()
          ? replacementTitle
          : undefined,
    });
    setChapterTitle('');
    setChapterReason('');
    setPivotCareerId('');
    setSwapModuleId('');
    setReplacementTitle('');
    setStorySaved(true);
    window.setTimeout(() => setStorySaved(false), 3000);
  };

  const handleAddSideQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSideQuest.trim()) return;
    addLearnerSideQuest(newSideQuest);
    setNewSideQuest('');
  };

  const pacingLabel =
    PACING_OPTIONS.find((p) => p.id === (checkins.pacingPreference ?? 'balanced'))
      ?.label ?? 'Balanced';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* RPG Hero Companion Header */}
      <section className="hud-panel overflow-hidden p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 sm:px-3 sm:py-1 sm:text-xs dark:bg-teal-500/15 dark:text-teal-200">
                <CalendarClock className="h-3.5 w-3.5" />
                Zone 4 · Mentor Tower
              </span>
              <StatusBadge status={checkins.status} />
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-300/60 bg-teal-50 px-2 py-0.5 font-game text-[10px] font-bold text-teal-800 sm:px-2.5 sm:text-[11px] dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-200">
                <Compass className="h-3 w-3" />
                {pacingLabel}
              </span>
            </div>
            <h1 className="mt-2 font-display text-xl font-bold leading-tight text-[var(--cb-text)] sm:text-2xl lg:text-3xl">
              Your Story, Your Pace &amp; Mentor Check-In
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--cb-text-muted)] sm:text-sm">
              Check in on how you feel, book a calm chat with {learner.mentorName}, or freely steer your career story in any direction you choose.
            </p>
          </div>

          {/* Live RPG Player Snapshot */}
          <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center sm:gap-2.5">
            <div className="min-w-0 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-2.5 py-2 text-xs sm:rounded-2xl sm:px-3.5 sm:py-2.5">
              <p className="truncate font-game text-[10px] font-bold uppercase tracking-wider text-[var(--cb-text-muted)]">
                Hero Level
              </p>
              <p className="mt-0.5 truncate font-game text-xs font-bold text-teal-700 sm:text-sm dark:text-teal-300">
                Lv {levelInfo.level} · {levelInfo.title}
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-amber-300/50 bg-amber-50/70 px-2.5 py-2 text-xs sm:rounded-2xl sm:px-3.5 sm:py-2.5 dark:border-amber-500/35 dark:bg-amber-500/10">
              <p className="truncate font-game text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Coins
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 font-game text-xs font-bold text-amber-900 sm:text-sm dark:text-amber-200">
                <Coins className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {rewards.careerCoins ?? 0}
              </p>
            </div>
            <div className="min-w-0 rounded-xl border border-teal-200 bg-teal-50/70 px-2.5 py-2 text-xs sm:rounded-2xl sm:px-3.5 sm:py-2.5 dark:border-teal-500/35 dark:bg-teal-500/10">
              <p className="truncate font-game text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                Next Chat
              </p>
              <p className="mt-0.5 truncate font-display text-[11px] font-bold text-[var(--cb-text)] sm:text-xs">
                {checkins.nextScheduledSession.date || 'Unbooked'}
              </p>
            </div>
          </div>
        </div>

        {/* Clean 3-Tab RPG Navigation (Progressive Disclosure) */}
        <div className="mt-3 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-[var(--cb-border)] pt-3 pb-0.5 sm:mt-4 sm:flex-wrap sm:gap-2 sm:pt-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('pulse')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'pulse'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <HeartPulse className="h-4 w-4" />
            <span>Pulse &amp; Mentor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('steer')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'steer'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <Wand2 className="h-4 w-4" />
            <span>Steer My Story</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'log'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
            }`}
          >
            <ScrollText className="h-4 w-4" />
            <span>Adventure Log</span>
            {sideQuests.filter((q) => !q.done).length > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                {sideQuests.filter((q) => !q.done).length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* TAB 1: PULSE & MENTOR BOOKING */}
      {activeTab === 'pulse' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pre-Session Pulse Check */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Mood &amp; Confidence Pulse
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <PointRewardPill
                  points={PULSE_CHECK_POINTS}
                  earned={rewards.rewardedTaskIds.includes('pulse-check:pre-session')}
                />
                {checkins.latestPulseCheck.submittedAt && (
                  <span className="text-[11px] text-[var(--cb-text-muted)]">
                    {checkins.latestPulseCheck.submittedAt}
                  </span>
                )}
              </div>
            </div>
            <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
              Share how you feel in your own words so {learner.companionName || "Dr Who's-Who"} paces your adventure gently.
            </p>

            <form onSubmit={handlePulseSubmit} className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[var(--cb-text)]">
                  Current Mood
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PULSE_MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPulseMood(m)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        pulseMood === m
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={pulseMood}
                  onChange={(e) => setPulseMood(e.target.value)}
                  placeholder="Or describe your mood in your own words..."
                  className="mt-2 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
                  <div className="flex justify-between text-xs font-bold text-[var(--cb-text)]">
                    <span>Anxiety</span>
                    <span className="text-amber-800 dark:text-amber-300">
                      {pulseAnxiety}/10
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={pulseAnxiety}
                    onChange={(e) => setPulseAnxiety(Number(e.target.value))}
                    className="mt-2 w-full accent-amber-600"
                  />
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex justify-between text-xs font-bold text-[var(--cb-text)]">
                    <span>Confidence</span>
                    <span className="text-emerald-800 dark:text-emerald-300">
                      {pulseConfidence}/10
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={pulseConfidence}
                    onChange={(e) => setPulseConfidence(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--cb-text)]">
                  Quick Note for {learner.mentorName}
                </label>
                <textarea
                  rows={2}
                  value={pulseNote}
                  onChange={(e) => setPulseNote(e.target.value)}
                  placeholder="Anything exciting or stressful on your mind this week..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-700"
              >
                {pulseSaved ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Pulse Saved · Grounded Shield (+15 DEF)!</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Save Mood Pulse Check</span>
                  </>
                )}
              </button>
            </form>

            {(aiDoctorSyncing || checkins.aiCheckinGuidance) && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs dark:border-teal-500/35 dark:bg-teal-500/10">
                <p className="font-game text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                  {learner.companionName || "Dr Who's-Who"} · Guide Note
                </p>
                {aiDoctorSyncing ? (
                  <p className="mt-1 text-[var(--cb-text-muted)]">
                    Listening to your Pulse Check...
                  </p>
                ) : (
                  <>
                    <p className="mt-1 font-bold text-[var(--cb-text)]">
                      {checkins.aiCheckinGuidance?.headline}
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[var(--cb-text-muted)]">
                      {checkins.aiCheckinGuidance?.message}
                    </p>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Booking Widget */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Video className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Book Next 30-Min Check-In
                </h2>
              </div>
              <PointRewardPill
                points={BOOKING_POINTS}
                earned={rewards.rewardedTaskIds.includes('booking:next-checkin')}
              />
            </div>
            <p className="mt-1 text-xs text-[var(--cb-text-muted)]">
              Pick a calm time slot after school or on Saturday morning.
            </p>

            <form onSubmit={handleBookSession} className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[var(--cb-text)]">
                  Available 30-Min Slots
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {BOOKING_SLOTS.map((slot) => {
                    const active =
                      selectedDate === slot.date && selectedTime === slot.time;
                    return (
                      <button
                        key={slot.label}
                        type="button"
                        onClick={() => {
                          setSelectedDate(slot.date);
                          setSelectedTime(slot.time);
                        }}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-500/20 dark:bg-teal-500/15 dark:text-teal-100'
                            : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text)] hover:border-teal-400'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 text-xs">
                {(['Video Clinic', 'In-Person Lab'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 font-semibold transition ${
                      mode === m
                        ? 'border-teal-500 bg-teal-50 text-teal-900 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-100'
                        : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] text-[var(--cb-text-muted)] hover:border-teal-400'
                    }`}
                  >
                    {m === 'Video Clinic' ? (
                      <Video className="h-3.5 w-3.5" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5" />
                    )}
                    {m}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--cb-text)]">
                  What would you like to talk about?
                </label>
                <textarea
                  rows={2}
                  value={agendaFocus}
                  onChange={(e) => setAgendaFocus(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
              >
                {bookingSaved ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Session Booked &amp; Synced!</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4" />
                    <span>Confirm 30-Min Check-In</span>
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: STEER MY STORY (PLAYER-DRIVEN AGENCY!) */}
      {activeTab === 'steer' && (
        <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-game text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                <Wand2 className="h-3.5 w-3.5" />
                You&apos;re the Hero · Steer Your Own Story
              </span>
              <h2 className="mt-2 font-display text-xl font-bold text-[var(--cb-text)]">
                Pivot Your Career Path, Pace &amp; Upcoming Quests
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-[var(--cb-text-muted)]">
                Changed your mind? Discovered a cool new interest? You&apos;re in charge here — adjust your path anytime and save it as a new chapter in your living roadmap.
              </p>
            </div>
            <PointRewardPill
              points={10}
              earned={rewards.rewardedTaskIds.includes('story-chapter:first')}
            />
          </div>

          <form onSubmit={handleSteerStorySubmit} className="mt-6 space-y-6">
            {/* 1. Self-Chosen Pacing */}
            <div>
              <p className="text-xs font-bold text-[var(--cb-text)]">
                1. Choose Your Adventure Pace
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {PACING_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = pacing === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPacing(opt.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500/30 dark:bg-teal-500/15'
                          : 'border-[var(--cb-border)] bg-[var(--cb-surface-alt)] hover:border-teal-400'
                      }`}
                    >
                      <Icon className="h-5 w-5 text-teal-600 dark:text-teal-300" />
                      <p className="mt-2 font-display text-sm font-bold text-[var(--cb-text)]">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--cb-text-muted)]">
                        {opt.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Freely Explore & Pivot Career Path */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  2. Switch or Add a Career Path (Optional)
                </label>
                <p className="mt-0.5 text-[11px] text-[var(--cb-text-muted)]">
                  Current:{' '}
                  {activePaths.length > 0
                    ? activePaths.map((p) => p.title).join(' + ')
                    : 'Still exploring!'}
                </p>
                <select
                  value={pivotCareerId}
                  onChange={(e) => setPivotCareerId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                >
                  <option value="">Keep my current career path(s)</option>
                  {CURATED_CAREER_DATABASE.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} · {c.cluster}
                    </option>
                  ))}
                </select>
                {pivotCareerId && (
                  <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs text-[var(--cb-text)]">
                    <input
                      type="checkbox"
                      checked={addAsSecondary}
                      onChange={(e) => setAddAsSecondary(e.target.checked)}
                      className="h-4 w-4 rounded accent-teal-600"
                    />
                    <span>Keep my other favorite path (dual-track up to 2)</span>
                  </label>
                )}
              </div>

              {/* 3. Remix an Upcoming Learning Plan Quest */}
              <div className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-4">
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  3. Remix an Upcoming Quest (Optional)
                </label>
                {unlocks.roadmapEvolutionUnlocked ? (
                  <>
                    <select
                      value={swapModuleId}
                      onChange={(e) => setSwapModuleId(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs font-medium text-[var(--cb-text)] outline-none focus:border-teal-500"
                    >
                      <option value="">Keep upcoming quests as they are</option>
                      {unfinishedModules.map((m) => (
                        <option key={m.id} value={m.id}>
                          M{m.monthNumber}: {m.title}
                        </option>
                      ))}
                    </select>
                    {swapModuleId && (
                      <input
                        type="text"
                        value={replacementTitle}
                        onChange={(e) => setReplacementTitle(e.target.value)}
                        placeholder="Give this quest your own fun project focus..."
                        className="mt-2 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                      />
                    )}
                  </>
                ) : (
                  <p className="mt-2 rounded-xl border border-teal-200/70 bg-teal-50/50 p-3 text-xs text-[var(--cb-text-muted)] dark:border-teal-500/30 dark:bg-teal-500/10">
                    You can already change your pace &amp; career path freely! Quest remixing unlocks once you enter Zone 3 (Skill Academy).
                  </p>
                )}
              </div>
            </div>

            {/* 4. Save New Story Chapter */}
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Chapter Title
                </label>
                <input
                  type="text"
                  value={chapterTitle}
                  onChange={(e) => setChapterTitle(e.target.value)}
                  placeholder="e.g., Trying out Game Design this month!"
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--cb-text)]">
                  Why this turn excites you
                </label>
                <input
                  type="text"
                  value={chapterReason}
                  onChange={(e) => setChapterReason(e.target.value)}
                  placeholder="Write in your own words..."
                  className="mt-1 w-full rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3 py-2 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--cb-text-muted)]">
                Updates Career Explorer, My Learning Plan, and your Story Timeline immediately.
              </p>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                {storySaved ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>New Story Chapter Saved!</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Save My Story Chapter</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 3: ADVENTURE LOG (PERSONAL SIDE QUESTS, STORY VERSIONS & CHECK-IN TIMELINE) */}
      {activeTab === 'log' && (
        <div className="space-y-6">
          {/* Personal Side Quests */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  My Personal Side Quests
                </h2>
                <p className="text-xs text-[var(--cb-text-muted)]">
                  Add small goals between mentor check-ins and earn +{CONSULTATION_ACTION_POINTS} XP each time you check one off.
                </p>
              </div>
              <span className="rounded-full bg-teal-50 px-3 py-1 font-game text-xs font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                {sideQuests.filter((q) => q.done).length}/{sideQuests.length} Done
              </span>
            </div>

            <form onSubmit={handleAddSideQuest} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newSideQuest}
                onChange={(e) => setNewSideQuest(e.target.value)}
                placeholder="e.g., Ask my science teacher about robotics club..."
                className="flex-1 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-xs text-[var(--cb-text)] outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Side Quest</span>
              </button>
            </form>

            {sideQuests.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[var(--cb-border)] p-4 text-center text-xs text-[var(--cb-text-muted)]">
                No personal side quests yet — write your first mini-goal above!
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {sideQuests.map((sq) => (
                  <div
                    key={sq.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] px-3.5 py-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => toggleLearnerSideQuest(sq.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      {sq.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span
                        className={`truncate font-medium text-[var(--cb-text)] ${
                          sq.done ? 'line-through opacity-65' : ''
                        }`}
                      >
                        {sq.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLearnerSideQuest(sq.id)}
                      aria-label={`Remove side quest ${sq.title}`}
                      className="rounded-lg p-1 text-slate-400 transition hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Living Roadmap Chapters */}
          <section className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-5 w-5 text-teal-700 dark:text-teal-300" />
                <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
                  Story Chapters &amp; Roadmap Evolution
                </h2>
              </div>
              <span className="rounded-full bg-[var(--cb-surface-alt)] px-3 py-1 text-xs font-semibold text-[var(--cb-text-muted)] ring-1 ring-[var(--cb-border)]">
                {checkins.roadmapVersions.length} Chapter
                {checkins.roadmapVersions.length === 1 ? '' : 's'}
              </span>
            </div>

            {checkins.roadmapVersions.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[var(--cb-border)] p-4 text-xs text-[var(--cb-text-muted)]">
                Use the <strong>Steer My Story</strong> tab anytime to log your very first chapter!
              </p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {checkins.roadmapVersions.map((ver) => {
                  const isPlayer = ver.changeType === 'learner_pivot';
                  return (
                    <div
                      key={ver.version}
                      className={`rounded-2xl border p-4 text-xs ${
                        isPlayer
                          ? 'border-amber-300/70 bg-amber-50/50 dark:border-amber-500/40 dark:bg-amber-500/10'
                          : 'border-teal-200 bg-teal-50/40 dark:border-teal-500/35 dark:bg-teal-500/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-game text-[10px] font-bold uppercase ${
                            isPlayer
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-teal-600 text-white'
                          }`}
                        >
                          {isPlayer ? 'Your Choice' : `Mentor · ${ver.version}`}
                        </span>
                        <span className="text-[11px] text-[var(--cb-text-muted)]">
                          {ver.date}
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-display text-sm font-bold text-[var(--cb-text)]">
                        {ver.title}
                      </h3>
                      <p className="mt-1 leading-relaxed text-[var(--cb-text-muted)]">
                        {ver.summary}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {ver.activeCareerTitles.map((t) => (
                          <span
                            key={t}
                            className="rounded-md border border-[var(--cb-border)] bg-[var(--cb-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cb-text)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Past Check-Ins History (Learner View — Private Doctor Notes Strictly Hidden) */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[var(--cb-text)]">
              Past 30-Min Check-In Timeline
            </h2>
            {checkins.consultations.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 text-xs text-[var(--cb-text-muted)]">
                Your mentor check-in summaries and shared takeaways will appear here after your first session.
              </p>
            ) : (
              <div className="space-y-3">
                {checkins.consultations.map((session) => (
                  <article
                    key={session.id}
                    className="rounded-2xl border border-[var(--cb-border)] bg-[var(--cb-surface)] p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cb-text-muted)]">
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-200">
                        {session.monthLabel}
                      </span>
                      <span>{session.date}</span>
                      <span>· {session.durationMinutes} min</span>
                      <span>· {session.mode}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[var(--cb-text)]">
                      {session.sessionTitle}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--cb-text-muted)]">
                      {session.sharedSummary}
                    </p>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-[var(--cb-border)] bg-[var(--cb-surface-alt)] p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--cb-text-muted)]">
                          Action Steps
                        </p>
                        <div className="mt-2 space-y-1.5">
                          {session.actionItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() =>
                                toggleConsultationActionItem(session.id, item.id)
                              }
                              className="flex w-full items-start gap-2 text-left text-xs text-[var(--cb-text)]"
                            >
                              {item.done ? (
                                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                              )}
                              <span className={item.done ? 'line-through opacity-70' : ''}>
                                {item.text}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-teal-200/70 bg-teal-50/50 p-3.5 text-xs dark:border-teal-500/30 dark:bg-teal-500/10">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-teal-800 dark:text-teal-300">
                          Your Takeaway
                        </p>
                        <p className="mt-2 italic text-[var(--cb-text)]">
                          &ldquo;{session.learnerReflection}&rdquo;
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
